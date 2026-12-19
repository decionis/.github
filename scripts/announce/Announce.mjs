// The announcement hub: what decionis/.github does with an announcement that
// AgentSafe's release or Decionis's deploy sends it. It validates the
// announcement, keeps one record of it under announcements/<id>.md, and
// rewrites the "What's new" block of the organization's profile from those
// records. The workflow (.github/workflows/announce.yml) posts the discussion
// and calls Accounts for the emails; this file owns everything that decides
// what is written.
//
// No dependencies: the records' front matter is a fixed set of keys, written
// and read here, so a small reader replaces a YAML parser.

import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";
import process from "node:process";

export const SOURCES = ["agentsafe", "decionis"];
export const PRODUCTS = { agentsafe: "AgentSafe", control: "Control", commerce: "Commerce" };

const LINK_PREFIXES = ["https://decionis.com/", "https://github.com/decionis/", "https://www.npmjs.com/package/@decionis/"];

function ourLink(url, parsed) {
  if (LINK_PREFIXES.some((prefix) => url.startsWith(prefix))) return true;
  return parsed.hostname.endsWith(".decionis.com") && /^[a-z0-9.-]+$/.test(parsed.hostname) && parsed.port === "" && parsed.username === "" && parsed.password === "";
}

export const EMAIL_STATES = ["pending", "sent", "skipped"];
const ID = /^(agentsafe|decionis)\/(\d{4})(\d{2})(\d{2})\/([a-z0-9]{1,60})$/;
const VERDICTS = /\b(ALLOW|ESCALATE|BLOCK)\b/;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const START = "<!-- whats-new:start -->";
const END = "<!-- whats-new:end -->";
const RECORD_KEYS = [
  "id",
  "source",
  "product",
  "title",
  "summary",
  "url",
  "email",
  "published_at",
  "discussion_url",
  "email_canary",
  "email_subscribers",
];

const oneLine = (value) => typeof value === "string" && !/[\r\n]/.test(value);

/** Every reason the payload cannot be announced; empty when it can. */
export function validate(payload) {
  const problems = [];
  if (payload === null || typeof payload !== "object") return ["the payload is not an object"];
  const { id, source, product, title, summary, url, email, body } = payload;
  const match = typeof id === "string" ? ID.exec(id) : null;
  if (!match) problems.push("id must be <agentsafe|decionis>/<yyyymmdd>/<slug>");
  else {
    const [, idSource, year, month, day] = match;
    const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
    if (date.getUTCMonth() !== Number(month) - 1 || date.getUTCDate() !== Number(day)) {
      problems.push("id names a date that does not exist");
    }
    if (idSource !== source) problems.push("source must match the id's first segment");
  }
  if (!SOURCES.includes(source)) problems.push(`source must be one of ${SOURCES.join(", ")}`);
  if (!Object.hasOwn(PRODUCTS, product ?? "")) {
    problems.push(`product must be one of ${Object.keys(PRODUCTS).join(", ")}`);
  }
  if (!oneLine(title) || title.trim().length === 0 || title.length > 120) {
    problems.push("title must be one line of 1 to 120 characters");
  }
  if (!oneLine(summary) || summary.trim().length === 0 || summary.length > 280) {
    problems.push("summary must be one line of 1 to 280 characters");
  }
  for (const [name, value] of [
    ["title", title],
    ["summary", summary],
  ]) {
    if (typeof value === "string" && VERDICTS.test(value)) {
      problems.push(`${name} must not name a verdict (ALLOW, ESCALATE, BLOCK)`);
    }
  }
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    parsed = null;
  }
  // A URL with spaces, brackets or parentheses would break the Markdown link it ends up in.
  if (!oneLine(url) || parsed?.protocol !== "https:" || /[\s()<>[\]]/.test(url)) {
    problems.push("url must be an https URL without spaces, brackets or parentheses");
  } else if (!ourLink(url, parsed)) {
    // The same rule as Accounts (ANNOUNCEMENT_LINK_PREFIXES), so an email is never refused there
    // after its Discussion is already posted.
    problems.push("url must be on decionis.com, a decionis.com subdomain, github.com/decionis/ or www.npmjs.com/package/@decionis/");
  }
  if (typeof email !== "boolean") problems.push("email must be true or false");
  if (typeof body !== "string" || body.trim().length === 0 || body.length > 20000) {
    problems.push("body must be 1 to 20,000 characters");
  }
  return problems;
}

/** The record's path, relative to the repository root. */
export const recordPath = (id) => `announcements/${id}.md`;

// Values are written as JSON strings, booleans or null, so every value reads
// back exactly and nothing in a title or summary can break the front matter.
export function renderRecord(record, body) {
  const lines = RECORD_KEYS.map((key) => `${key}: ${JSON.stringify(record[key] ?? null)}`);
  return `---\n${lines.join("\n")}\n---\n\n${body.trim()}\n`;
}

export function parseRecord(text) {
  const match = /^---\n([\s\S]*?)\n---\n\n?([\s\S]*)$/.exec(text);
  if (!match) throw new Error("the record has no front matter");
  const record = {};
  for (const line of match[1].split("\n")) {
    const at = line.indexOf(": ");
    const key = line.slice(0, at);
    if (at < 0 || !RECORD_KEYS.includes(key)) throw new Error(`unexpected front matter line: ${line}`);
    record[key] = JSON.parse(line.slice(at + 2));
  }
  return { record, body: match[2].trimEnd() };
}

/** "Dec 19, 2026" from the id's date. */
export function displayDate(id) {
  const [, , year, month, day] = ID.exec(id);
  return `${MONTHS[Number(month) - 1]} ${Number(day)}, ${year}`;
}

const escapeLinkText = (text) => text.replace(/([\\[\]*_`<>])/g, "\\$1");

export function whatsNewLine(record) {
  return `- **${escapeLinkText(record.title)}** (${PRODUCTS[record.product]}, ${displayDate(record.id)}): ${escapeLinkText(record.summary)} [Read more](${record.url})`;
}

/** The profile with only the marked block replaced by the latest five records, newest first. */
export function rewriteWhatsNew(readme, records) {
  const start = readme.indexOf(START);
  const end = readme.indexOf(END);
  if (start < 0 || end < start) {
    throw new Error(`profile/README.md has no ${START} … ${END} block`);
  }
  const latest = [...records]
    .sort((a, b) => b.published_at.localeCompare(a.published_at) || b.id.localeCompare(a.id))
    .slice(0, 5);
  const block = latest.length > 0 ? latest.map(whatsNewLine).join("\n") : "Nothing yet.";
  return `${readme.slice(0, start + START.length)}\n${block}\n${readme.slice(end)}`;
}

/** The discussion's body: the announcement, then where it came from and how to get the emails. */
export function discussionBody(record, body, preferencesUrl) {
  const from = record.source === "agentsafe" ? "AgentSafe" : "Decionis";
  const lines = [body.trim(), "", "---", "", `From ${from}. [Read more](${record.url}).`];
  if (preferencesUrl) lines.push(`Get Decionis product updates by email: ${preferencesUrl}`);
  lines.push("", `<!-- announcement:${record.id} -->`);
  return `${lines.join("\n")}\n`;
}

/** The body Accounts' POST /v1/internal/announcements/send takes. */
export function sendRequest(record, audience) {
  if (audience !== "canary" && audience !== "subscribers") throw new Error(`unknown audience ${audience}`);
  return {
    announcement_id: record.id,
    audience,
    product: record.product,
    title: record.title,
    summary: record.summary,
    url: record.url,
  };
}

async function readAllRecords(root) {
  const announcements = join(root, "announcements");
  const records = [];
  const walk = async (directory) => {
    let entries;
    try {
      entries = await readdir(directory, { withFileTypes: true });
    } catch (error) {
      if (error.code === "ENOENT") return;
      throw error;
    }
    for (const entry of entries) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) await walk(path);
      else if (entry.isFile() && entry.name.endsWith(".md")) {
        const id = relative(announcements, path).replaceAll(sep, "/").slice(0, -3);
        if (ID.test(id)) records.push(parseRecord(await readFile(path, "utf8")).record);
      }
    }
  };
  await walk(announcements);
  return records;
}

const exists = async (path) =>
  readFile(path, "utf8").then(
    () => true,
    (error) => {
      if (error.code === "ENOENT") return false;
      throw error;
    },
  );

/**
 * Records a dispatched announcement and rewrites the profile. A record that
 * exists is left as it is: an announcement is published once, ever.
 */
export async function publish({ root, payload, now }) {
  const problems = validate(payload);
  if (problems.length > 0) throw new Error(`refused: ${problems.join("; ")}`);
  const path = join(root, recordPath(payload.id));
  if (await exists(path)) {
    const { record } = parseRecord(await readFile(path, "utf8"));
    return { created: false, record };
  }
  const record = {
    id: payload.id,
    source: payload.source,
    product: payload.product,
    title: payload.title,
    summary: payload.summary,
    url: payload.url,
    email: payload.email,
    published_at: now.toISOString(),
    discussion_url: null,
    email_canary: payload.email ? "pending" : "skipped",
    email_subscribers: payload.email ? "pending" : "skipped",
  };
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, renderRecord(record, payload.body));
  const readmePath = join(root, "profile", "README.md");
  const readme = await readFile(readmePath, "utf8");
  await writeFile(readmePath, rewriteWhatsNew(readme, await readAllRecords(root)));
  return { created: true, record };
}

/** Sets one state key of a record; only the keys the workflow advances. */
export async function setState({ root, id, key, value }) {
  if (!ID.test(id)) throw new Error("bad id");
  const allowed = {
    discussion_url: (v) => /^https:\/\/github\.com\/(?:orgs\/decionis|decionis\/\.github)\/discussions\/\d+$/.test(v),
    email_canary: (v) => EMAIL_STATES.includes(v),
    email_subscribers: (v) => EMAIL_STATES.includes(v),
  };
  if (!allowed[key]?.(value)) throw new Error(`refused: ${key}=${value}`);
  const path = join(root, recordPath(id));
  const { record, body } = parseRecord(await readFile(path, "utf8"));
  record[key] = value;
  await writeFile(path, renderRecord(record, body));
  return record;
}

async function writeOutputs(outputs) {
  const file = process.env.GITHUB_OUTPUT;
  const text = Object.entries(outputs)
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  if (file) await writeFile(file, `${text}\n`, { flag: "a" });
  else process.stdout.write(`${text}\n`);
}

// The workflow's entry points. Text that came from the payload is written to
// files, never echoed into a shell.
async function main([command, ...args]) {
  const root = process.cwd();
  if (command === "publish") {
    const event = JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH, "utf8"));
    let result;
    if (event.client_payload) {
      result = await publish({ root, payload: event.client_payload, now: new Date() });
    } else {
      const id = event.inputs?.id ?? "";
      if (!ID.test(id)) throw new Error("workflow_dispatch needs the id of a recorded announcement");
      result = { created: false, record: parseRecord(await readFile(join(root, recordPath(id)), "utf8")).record };
    }
    const { record } = result;
    const { body } = parseRecord(await readFile(join(root, recordPath(record.id)), "utf8"));
    const out = process.env.RUNNER_TEMP ?? root;
    await writeFile(join(out, "discussion-title.txt"), record.title);
    await writeFile(join(out, "discussion-body.md"), discussionBody(record, body, process.env.EMAIL_PREFERENCES_URL));
    await writeOutputs({
      created: String(result.created),
      id: record.id,
      email: String(record.email),
      needs_discussion: String(record.discussion_url === null),
      email_canary: record.email_canary,
      email_subscribers: record.email_subscribers,
    });
    return;
  }
  if (command === "set") {
    const [id, key, value] = args;
    await setState({ root, id, key, value });
    return;
  }
  if (command === "discussion-request") {
    // The createDiscussion call as a JSON body, so no title or body is ever
    // read by a shell or coerced to another type.
    const [repositoryId, categoryId] = args;
    const out = process.env.RUNNER_TEMP ?? root;
    const request = {
      query:
        "mutation($repository: ID!, $category: ID!, $title: String!, $body: String!) { createDiscussion(input: {repositoryId: $repository, categoryId: $category, title: $title, body: $body}) { discussion { url } } }",
      variables: {
        repository: repositoryId,
        category: categoryId,
        title: await readFile(join(out, "discussion-title.txt"), "utf8"),
        body: await readFile(join(out, "discussion-body.md"), "utf8"),
      },
    };
    process.stdout.write(`${JSON.stringify(request)}\n`);
    return;
  }
  if (command === "request") {
    const [id, audience] = args;
    if (!ID.test(id ?? "")) throw new Error("bad id");
    const { record } = parseRecord(await readFile(join(root, recordPath(id)), "utf8"));
    process.stdout.write(`${JSON.stringify(sendRequest(record, audience))}\n`);
    return;
  }
  throw new Error(
    "usage: Announce.mjs publish | set <id> <key> <value> | request <id> <canary|subscribers> | discussion-request <repository id> <category id>",
  );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv.slice(2)).catch((error) => {
    process.stderr.write(`::error::${error.message}\n`);
    process.exit(1);
  });
}

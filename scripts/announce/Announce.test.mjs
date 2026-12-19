import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import {
  discussionBody,
  parseRecord,
  publish,
  recordPath,
  renderRecord,
  rewriteWhatsNew,
  sendRequest,
  setState,
  validate,
  whatsNewLine,
} from "./Announce.mjs";

const payload = (overrides = {}) => ({
  id: "agentsafe/20261219/xmlbodies",
  source: "agentsafe",
  product: "agentsafe",
  title: "Policy can read XML and SOAP bodies",
  summary: "A route with xml: shows policy the fields of an XML or SOAP body.",
  url: "https://github.com/decionis/agent-safe-pipeline/blob/master/docs/gateway/xml.md",
  email: false,
  body: "From 1.0.0, a route with `xml:` shows policy the fields of a SOAP body.",
  ...overrides,
});

const profile = (block = "Nothing yet.") =>
  `# Decionis\n\n## What's new\n\n<!-- whats-new:start -->\n${block}\n<!-- whats-new:end -->\n\n## Start here\n`;

const withRepo = async (run) => {
  const root = await mkdtemp(join(tmpdir(), "announce-"));
  try {
    await mkdir(join(root, "announcements"));
    await writeFile(join(root, "announcements", "README.md"), "# Announcements\n");
    await mkdir(join(root, "profile"));
    await writeFile(join(root, "profile", "README.md"), profile());
    return await run(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
};

describe("validate", () => {
  it("accepts a well-formed announcement", () => {
    assert.deepEqual(validate(payload()), []);
  });

  for (const [name, overrides, problem] of [
    ["an id without a slug", { id: "agentsafe/20261219" }, /id must be/],
    ["a hyphenated slug", { id: "agentsafe/20261219/xml-bodies" }, /id must be/],
    ["a date that does not exist", { id: "agentsafe/20260231/xml" }, /does not exist/],
    ["a source that disagrees with the id", { source: "decionis" }, /match the id/],
    ["an unknown source", { id: "shield/20261219/x", source: "shield" }, /source must be one of/],
    ["an unknown product", { product: "continuity" }, /product must be one of/],
    ["a two-line title", { title: "one\ntwo" }, /title must be one line/],
    ["a summary over 280 characters", { summary: "x".repeat(281) }, /summary must be one line of 1 to 280/],
    ["a verdict in the title", { title: "Now ESCALATE to a person" }, /title must not name a verdict/],
    ["a verdict in the summary", { summary: "A BLOCK is final." }, /summary must not name a verdict/],
    ["an http url", { url: "http://decionis.com/x" }, /https URL/],
    ["a url that would break the link", { url: "https://decionis.com/a)b" }, /https URL/],
    ["a link off Decionis", { url: "https://example.com/post" }, /decionis\.com subdomain/],
    ["a look-alike host", { url: "https://decionis.com.example.net/x" }, /decionis\.com subdomain/],
    ["another GitHub organization", { url: "https://github.com/decionis-fake/x" }, /decionis\.com subdomain/],
    ["a non-boolean email flag", { email: "yes" }, /email must be true or false/],
    ["an empty body", { body: "  " }, /body must be/],
    ["a body over 20,000 characters", { body: "x".repeat(20001) }, /body must be/],
  ]) {
    it(`refuses ${name}`, () => {
      const problems = validate(payload(overrides));
      assert.ok(
        problems.some((p) => problem.test(p)),
        `expected ${problem} in ${JSON.stringify(problems)}`,
      );
    });
  }

  it("accepts the links Accounts accepts", () => {
    for (const url of [
      "https://decionis.com/docs",
      "https://docs.decionis.com/control",
      "https://github.com/decionis/agent-safe-pipeline/releases/tag/v1.0.0",
      "https://www.npmjs.com/package/@decionis/agentsafe",
    ]) {
      assert.deepEqual(validate(payload({ url })), [], url);
    }
  });

  it("refuses something that is not an object", () => {
    assert.deepEqual(validate(null), ["the payload is not an object"]);
  });
});

describe("records", () => {
  it("round-trip every value, whatever the text holds", () => {
    const record = {
      id: "decionis/20261220/console",
      source: "decionis",
      product: "control",
      title: 'A title with "quotes", colons: and ---',
      summary: "A summary\\ with a backslash and a # sign",
      url: "https://decionis.com/docs",
      email: true,
      published_at: "2026-12-20T09:00:00.000Z",
      discussion_url: null,
      email_canary: "pending",
      email_subscribers: "pending",
    };
    const text = renderRecord(record, "Body\n\n---\nwith a rule");
    assert.deepEqual(parseRecord(text), { record, body: "Body\n\n---\nwith a rule" });
  });

  it("are refused when the front matter holds an unknown key", () => {
    assert.throws(() => parseRecord('---\nowner: "x"\n---\n\nBody\n'), /unexpected front matter/);
  });
});

describe("the What's new block", () => {
  const record = (id, publishedAt, title = id) => ({
    ...payload({ id, title, source: id.split("/")[0] }),
    published_at: publishedAt,
  });

  it("formats a line with the product and the date from the id", () => {
    assert.equal(
      whatsNewLine(record("agentsafe/20261219/xmlbodies", "2026-12-19T10:00:00Z", "XML [bodies]")),
      "- **XML \\[bodies\\]** (AgentSafe, Dec 19, 2026): A route with xml: shows policy the fields of an XML or SOAP body. [Read more](https://github.com/decionis/agent-safe-pipeline/blob/master/docs/gateway/xml.md)",
    );
  });

  it("keeps the latest five, newest first, and touches nothing outside the markers", () => {
    const records = [1, 2, 3, 4, 5, 6].map((n) =>
      record(`decionis/2026121${n}/item${n}`, `2026-12-1${n}T00:00:00Z`, `Item ${n}`),
    );
    const out = rewriteWhatsNew(profile("old line"), records);
    assert.match(out, /^# Decionis\n\n## What's new\n\n<!-- whats-new:start -->\n/);
    assert.match(out, /<!-- whats-new:end -->\n\n## Start here\n$/);
    const titles = [...out.matchAll(/\*\*(Item \d)\*\*/g)].map((m) => m[1]);
    assert.deepEqual(titles, ["Item 6", "Item 5", "Item 4", "Item 3", "Item 2"]);
    assert.doesNotMatch(out, /old line/);
  });

  it("refuses a profile without the markers", () => {
    assert.throws(() => rewriteWhatsNew("# Decionis\n", []), /no <!-- whats-new:start -->/);
  });
});

describe("publish", () => {
  it("records a new announcement and rewrites the profile", () =>
    withRepo(async (root) => {
      const now = new Date("2026-12-19T21:00:00Z");
      const { created, record } = await publish({ root, payload: payload({ email: true }), now });
      assert.equal(created, true);
      assert.equal(record.published_at, "2026-12-19T21:00:00.000Z");
      assert.equal(record.email_canary, "pending");
      assert.equal(record.email_subscribers, "pending");
      const saved = parseRecord(await readFile(join(root, recordPath(record.id)), "utf8"));
      assert.equal(saved.body, payload().body);
      assert.match(await readFile(join(root, "profile", "README.md"), "utf8"), /\*\*Policy can read XML and SOAP bodies\*\*/);
    }));

  it("marks both email stages skipped when the announcement is not emailed", () =>
    withRepo(async (root) => {
      const { record } = await publish({ root, payload: payload(), now: new Date() });
      assert.equal(record.email_canary, "skipped");
      assert.equal(record.email_subscribers, "skipped");
    }));

  it("publishes an announcement once, ever: a second dispatch changes nothing", () =>
    withRepo(async (root) => {
      await publish({ root, payload: payload(), now: new Date("2026-12-19T21:00:00Z") });
      const readme = await readFile(join(root, "profile", "README.md"), "utf8");
      const again = await publish({
        root,
        payload: payload({ title: "A different title" }),
        now: new Date("2026-12-20T21:00:00Z"),
      });
      assert.equal(again.created, false);
      assert.equal(again.record.title, "Policy can read XML and SOAP bodies");
      assert.equal(await readFile(join(root, "profile", "README.md"), "utf8"), readme);
    }));

  it("refuses an invalid payload before writing anything", () =>
    withRepo(async (root) => {
      await assert.rejects(publish({ root, payload: payload({ product: "x" }), now: new Date() }), /refused/);
      assert.equal(await readFile(join(root, "profile", "README.md"), "utf8"), profile());
    }));
});

describe("setState", () => {
  it("advances an email stage and records the discussion", () =>
    withRepo(async (root) => {
      await publish({ root, payload: payload({ email: true }), now: new Date() });
      await setState({ root, id: payload().id, key: "email_canary", value: "sent" });
      const record = await setState({
        root,
        id: payload().id,
        key: "discussion_url",
        value: "https://github.com/decionis/.github/discussions/12",
      });
      assert.equal(record.email_canary, "sent");
      assert.equal(record.discussion_url, "https://github.com/decionis/.github/discussions/12");
    }));

  it("records the organization Discussion URL returned by GitHub", () =>
    withRepo(async (root) => {
      await publish({ root, payload: payload(), now: new Date() });
      const url = "https://github.com/orgs/decionis/discussions/12";
      await setState({ root, id: payload().id, key: "discussion_url", value: url });
      const saved = parseRecord(await readFile(join(root, recordPath(payload().id)), "utf8"));
      assert.equal(saved.record.discussion_url, url);
    }));

  it("refuses any other key, value or discussion host", () =>
    withRepo(async (root) => {
      await publish({ root, payload: payload(), now: new Date() });
      for (const [key, value] of [
        ["title", "x"],
        ["email_canary", "done"],
        ["discussion_url", "https://example.com/discussions/1"],
        ["discussion_url", "https://github.com/orgs/another-org/discussions/12"],
      ]) {
        await assert.rejects(setState({ root, id: payload().id, key, value }), /refused/);
      }
    }));
});

describe("what goes out", () => {
  it("the discussion carries the source, the link, the preferences page and a marker", () => {
    const record = { ...payload(), published_at: "2026-12-19T00:00:00Z" };
    const body = discussionBody(record, "Hello.", "https://accounts.decionis.com/email-preferences");
    assert.match(body, /^Hello\.\n\n---\n\nFrom AgentSafe\. \[Read more\]\(https:\/\/github\.com/);
    assert.match(body, /Get Decionis product updates by email: https:\/\/accounts\.decionis\.com\/email-preferences/);
    assert.match(body, /<!-- announcement:agentsafe\/20261219\/xmlbodies -->\n$/);
    assert.doesNotMatch(discussionBody(record, "Hello.", ""), /product updates by email/);
  });

  it("the Accounts request names the audience and nothing beyond the contract", () => {
    const record = { ...payload(), published_at: "x" };
    assert.deepEqual(sendRequest(record, "canary"), {
      announcement_id: "agentsafe/20261219/xmlbodies",
      audience: "canary",
      product: "agentsafe",
      title: "Policy can read XML and SOAP bodies",
      summary: "A route with xml: shows policy the fields of an XML or SOAP body.",
      url: "https://github.com/decionis/agent-safe-pipeline/blob/master/docs/gateway/xml.md",
    });
    assert.throws(() => sendRequest(record, "everyone"), /unknown audience/);
  });
});

describe("the command line the workflow runs", () => {
  it("publishes from the dispatch event, writes the outputs and builds the discussion request", async () => {
    const { spawnSync } = await import("node:child_process");
    const { fileURLToPath } = await import("node:url");
    const script = fileURLToPath(new URL("./Announce.mjs", import.meta.url));
    await withRepo(async (root) => {
      const event = join(root, "event.json");
      const output = join(root, "output.txt");
      await writeFile(event, JSON.stringify({ client_payload: payload({ email: true, title: "2026" }) }));
      const env = {
        ...process.env,
        GITHUB_EVENT_PATH: event,
        GITHUB_OUTPUT: output,
        RUNNER_TEMP: root,
        EMAIL_PREFERENCES_URL: "https://accounts.decionis.com/email-preferences",
      };
      const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd: root, env, encoding: "utf8" });
      const published = run("publish");
      assert.equal(published.status, 0, published.stderr);
      const outputs = await readFile(output, "utf8");
      assert.match(outputs, /^created=true$/m);
      assert.match(outputs, /^id=agentsafe\/20261219\/xmlbodies$/m);
      assert.match(outputs, /^email=true$/m);
      assert.match(outputs, /^needs_discussion=true$/m);
      const request = JSON.parse(run("discussion-request", "R_1", "DIC_1").stdout);
      // A title of digits stays a string: nothing coerces it.
      assert.equal(request.variables.title, "2026");
      assert.equal(request.variables.repository, "R_1");
      assert.match(request.variables.body, /<!-- announcement:agentsafe\/20261219\/xmlbodies -->/);
      const send = JSON.parse(run("request", "agentsafe/20261219/xmlbodies", "subscribers").stdout);
      assert.equal(send.audience, "subscribers");
      const refused = run("request", "../../etc/passwd", "canary");
      assert.notEqual(refused.status, 0);
    });
  });
});

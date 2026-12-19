#!/usr/bin/env bash
# Asks Decionis Accounts to send a recorded announcement to one audience.
# Accounts answers 202 with "queued" or, for a send it already made,
# "already_sent", so this is safe to rerun. Any other answer fails the job.
set -euo pipefail
: "${ACCOUNTS_API_URL:?the ACCOUNTS_API_URL variable is not set}"
: "${ACCOUNTS_ANNOUNCEMENT_TOKEN:?the ACCOUNTS_ANNOUNCEMENT_TOKEN secret is not set}"
: "${ID:?}" "${AUDIENCE:?}"
work="${RUNNER_TEMP:-/tmp}"
node scripts/announce/Announce.mjs request "$ID" "$AUDIENCE" > "$work/request.json"
status="$(curl -sS --max-time 60 -o "$work/response.json" -w '%{http_code}' \
  -X POST "${ACCOUNTS_API_URL%/}/v1/internal/announcements/send" \
  -H "authorization: Bearer $ACCOUNTS_ANNOUNCEMENT_TOKEN" \
  -H "content-type: application/json" \
  --data-binary @"$work/request.json")"
if [[ "$status" != "202" ]]; then
  echo "::error::Accounts answered $status for $ID ($AUDIENCE): $(head -c 500 "$work/response.json")"
  exit 1
fi
# shellcheck disable=SC2016 # a JavaScript template string, not a shell expansion
summary="$(node -e 'const r=JSON.parse(require("node:fs").readFileSync(process.argv[1],"utf8")); console.log(`${r.audience}: ${r.state}, ${r.recipients} recipient(s)`)' "$work/response.json")"
echo "$ID $summary"
if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then echo "- \`$ID\` $summary" >> "$GITHUB_STEP_SUMMARY"; fi

#!/usr/bin/env bash
# Sets one state key of a recorded announcement and pushes it to master,
# rebasing over any record another run pushed meanwhile.
set -euo pipefail
key="$1"
value="$2"
: "${ID:?}"
node scripts/announce/Announce.mjs set "$ID" "$key" "$value"
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git add announcements
git commit -s -q -m "announce: $ID $key=$value"
for _ in 1 2 3; do
  if git push -q origin HEAD:master; then exit 0; fi
  git pull -q --rebase origin master
done
echo "::error::Could not record $key=$value for $ID; the send itself succeeded."
exit 1

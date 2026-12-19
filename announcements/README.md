# Announcements

One record per announcement the organization has published, at `<source>/<yyyymmdd>/<slug>.md`.
[`.github/workflows/announce.yml`](../.github/workflows/announce.yml) writes them; nobody edits
them by hand except to repair a record whose discussion was posted but not recorded.

AgentSafe's release and Decionis's production deploy send each new announcement file
(`announcements/<yyyymmdd>/<slug>.md` in their own repositories, reviewed in the pull request that
ships the feature) here as a `repository_dispatch` of type `announcement`. The workflow:

1. records it here, once, ever: a second dispatch of the same id changes nothing;
2. rewrites the "What's new" block of [`profile/README.md`](../profile/README.md), between
   `<!-- whats-new:start -->` and `<!-- whats-new:end -->`, with the latest five records;
3. posts it to this repository's Discussions, in Announcements;
4. when the announcement says `email: true`, asks Decionis Accounts to send it to the internal
   canary list, then, after one approval on the `announcements` environment, to every user who
   turned on product updates. Accounts holds the addresses and the consent; this repository never
   sees an address.

A record's link must be on decionis.com, a decionis.com subdomain, `github.com/decionis/` or
`www.npmjs.com/package/@decionis/`. That is the rule Accounts applies before it emails anyone, so the
hub refuses any other link before it posts the Discussion.

## Setup

| Where                         | What                                                                                                   |
| ----------------------------- | ------------------------------------------------------------------------------------------------------ |
| Environment `announcements`   | Required reviewer: the person who approves the send to everyone; secret `ACCOUNTS_ANNOUNCEMENT_TOKEN`  |
| Repository secret             | `ACCOUNTS_ANNOUNCEMENT_TOKEN`, the Accounts credential scoped to `POST /v1/internal/announcements/send` |
| Repository variables          | `ACCOUNTS_API_URL`; `EMAIL_PREFERENCES_URL`, the page where a user turns product updates on            |
| The GitHub App the senders use | Installed on this repository with Contents (read and write)                                           |

Rerun an email stage for a recorded announcement:

```sh
gh workflow run announce.yml -R decionis/.github -f id=<source>/<yyyymmdd>/<slug>
```

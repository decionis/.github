---
id: "agentsafe/20261219/delegation"
source: "agentsafe"
product: "agentsafe"
title: "A system of record can check the delegation a vendor's agent acted under"
summary: "The Verifying Provider Profile checks the delegation chain behind a vendor's agent before the grant is recorded, in all five verifiers."
url: "https://github.com/decionis/agent-safe-pipeline/discussions/564"
email: false
published_at: "2026-12-19T20:45:00.000Z"
discussion_url: null
email_canary: "skipped"
email_subscribers: "skipped"
---

When a vendor's agent acts for a customer, the system it writes to has had one question it could
not answer: on whose authority, and within what limits?

The Verifying Provider Profile now answers it at step 7a. The authority's claim attestation
carries the delegation chain (RFC 8693 `act`, nested once per link, and RFC 9396
`authorization_details`), and the provider checks it before it records the grant:

- a chain the authority did not issue is refused `DELEGATION_INVALID`;
- an action, resource or environment some link does not allow is refused
  `DELEGATION_OUT_OF_SCOPE`;
- a provider that accepts only the customer's own agents answers `DELEGATION_NOT_ACCEPTED`;
- an accepted grant hands back who acted, under which links;
- when the attestation names its delegation (`dlg_id`), the name must match the chain.

All five implementations check it from the same vectors: the reference in
`@decionis/agentsafe`, and the Go, Java, Rust and .NET verifiers under `verifiers/`. A provider
that never sees a delegated grant behaves as before.

Spec: [Verifying Provider Profile, step 7a](https://github.com/decionis/agent-safe-pipeline/blob/master/docs/authority/verifying-provider.md).
If you run a system that vendors' agents write to, we would like to hear how you decide today
who may act for whom.

<div align="center">

# Decionis

**Decide whether an AI agent's action is authorized before it runs, and keep a signed record of every decision.**

*Before AI acts, Decionis decides.*

[![Status](https://img.shields.io/badge/status-live-brightgreen)](https://decionis.com/?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery)
[![Docs](https://img.shields.io/badge/docs-decionis.com-blue)](https://decionis.com/docs?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery)
[![Sandbox](https://img.shields.io/badge/sandbox-no_account_needed-8250df)](https://decionis.com/sandbox?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery)
[![Community](https://img.shields.io/badge/community-policy_exchange-e85aad)](https://decionis.com/policy-exchange?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery)

</div>

---

Before an AI agent refunds $450, releases a $25,000 payout, changes production data, or triggers a deploy, Decionis evaluates that exact action against **your** policy. The same input always gets the same verdict, and your systems enforce it:

- **ALLOW**: the action runs, once, with no human needed.
- **ESCALATE**: a named person in your organization approves it first.
- **BLOCK**: the action never runs.

An allowed action gets a **single-use execution grant**. Every verdict becomes an Ed25519-signed **Decision Dossier** that anyone can verify offline, without an account.

## Try it in 30 seconds, no account

```sh
npx @decionis/agentsafe test
```

This sends the same risky requests to a synthetic target three ways: directly, through the gateway in shadow, and through the gateway enforcing. It prints what got through each time and ends with `Verdict BOUNDARY HOLDS`. Nothing real is called.

[AgentSafe](https://github.com/decionis/agentsafe) is the open-source runtime for Decionis Control: the gateway between your agents and the APIs they call. Decionis decides; AgentSafe makes sure only that decision runs. It runs the [Compromised Principal Test](https://github.com/decionis/agentsafe/blob/master/docs/compromised-principal-test.md) on every pull request and holds an [OpenSSF Best Practices](https://www.bestpractices.dev/projects/14098) badge.

## What's new

<!-- whats-new:start -->
- **AgentSafe v1.3.0** (AgentSafe, Dec 24, 2026): 1 change: Verifying Provider Profile 0.6.1: the troubleshooting table is marked informative and says more. [Read more](https://github.com/decionis/agentsafe/releases/tag/v1.3.0)
- **AgentSafe v1.2.0** (AgentSafe, Dec 22, 2026): 0 changes, listed in the release notes. [Read more](https://github.com/decionis/agent-safe-pipeline/releases/tag/v1.2.0)
- **AgentSafe v1.1.0** (AgentSafe, Dec 22, 2026): 0 changes, listed in the release notes. [Read more](https://github.com/decionis/agent-safe-pipeline/releases/tag/v1.1.0)
- **AgentSafe v1.0.0** (AgentSafe, Dec 19, 2026): 8 changes: A release announces itself, here and on github.com/decionis; A release publishes the verifiers and finishes its own follow-up; A proxy overhead benchmark, a flow diagram and a recorded demo; and more. [Read more](https://github.com/decionis/agent-safe-pipeline/releases/tag/v1.0.0)
- **A system of record can check the delegation a vendor's agent acted under** (AgentSafe, Dec 19, 2026): The Verifying Provider Profile checks the delegation chain behind a vendor's agent before the grant is recorded, in all five verifiers. [Read more](https://github.com/decionis/agent-safe-pipeline/discussions/564)
<!-- whats-new:end -->

## Start here

### Control: decide before AI agents act

| What you want to gate | Repository | Try it | Account |
| --- | --- | --- | --- |
| **An agent's calls to your APIs.** The gateway holds each request, asks Decionis, and forwards an allowed one exactly once. | [`decionis/agentsafe`](https://github.com/decionis/agentsafe) | `npx @decionis/agentsafe test` | None to try |
| **A coding agent's tools (MCP).** A policy gate between Claude Code, Codex or Copilot and their tools. | [`decionis/mcp`](https://github.com/decionis/mcp) | `claude mcp add decionis -- npx -y --package=@decionis/mcp decionis-mcp` | None to try |
| **A CI step (Govern).** One verdict before a deploy, migration or infrastructure change runs, on GitHub Actions, GitLab CI or Jenkins; shadow or enforce. | [`decionis/govern`](https://github.com/decionis/govern) | `uses: decionis/govern@v2` | API key |
| **Agents in Docker.** A Docker Desktop extension that shows governed agent activity, plus the containerized MCP gate (`decionis/mcp`). | [`decionis/docker`](https://github.com/decionis/docker) | `docker extension install decionis/desktop-extension:0.2.1` | None to try |
| **A decision from your own code.** Ask Decionis about a proposed action from Node.js. | [`@decionis/sdk`](https://www.npmjs.com/package/@decionis/sdk) | [Quickstart](https://decionis.com/docs/quickstart?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery) | API key |
| **A dossier you were handed.** Check its signature, offline. | [`@decionis/verify`](https://www.npmjs.com/package/@decionis/verify) | `npx @decionis/verify "<the dossier's verification link>"` | None |

### Commerce: decide before the order commits

**Decionis Commerce (formerly Commerce Gate)** holds margin floors, discount stacking and oversell before an order commits. [Install Decionis Checkout Gate on Shopify](https://apps.shopify.com/decionis-checkout-gate): it starts in read-only Shadow Mode. [Commerce](https://decionis.com/commerce?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery) · [Shadow Mode](https://decionis.com/shadow-mode?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery)

<details>
<summary><b>More from Decionis</b></summary>

- **Shield**: consumer spending authority. An app, a checkout or an AI agent asks before money moves, and Shield decides whether it has permission. [`decionis/shield-js`](https://github.com/decionis/shield-js) · [`decionis/shield-swift`](https://github.com/decionis/shield-swift) · `npm install @decionis/shield` · [Shield](https://decionis.com/shield?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery) · [App Store](https://apps.apple.com/us/app/decionis-shield/id6787201626)
- **Presence**: verify who is really present before an escalated action runs, in Go, Swift or Kong Gateway. [`decionis/presence-go`](https://github.com/decionis/presence-go) · [`decionis/presence-swift`](https://github.com/decionis/presence-swift) · [`decionis/kong-plugin-presence`](https://github.com/decionis/kong-plugin-presence) · `go get github.com/decionis/presence-go@latest` · [Docs](https://presence.decionis.com/developers/quickstart?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery) · [Kong](https://presence.decionis.com/developers/kong?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery)
- **Steward**: open-source customer support decisioning. One queue of limit reviews, expansion, friction and KYC escalations, with the evidence behind each; decisions are recorded and executed by Decionis. [`decionis/steward`](https://github.com/decionis/steward) · [Live demo, hosted on Vercel](https://decionis-steward.vercel.app): no account, nothing to install.

</details>

**Try a policy in your browser.** The [Sandbox](https://decionis.com/sandbox?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery) runs a real policy check and returns a real verdict and signed dossier, with no account.

**Start without changing production.** [Shadow Mode](https://decionis.com/shadow-mode?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery) evaluates your real traffic read-only. Nothing is held or blocked until you turn on enforcement.

**AI agents start at [decionis.com/llms.txt](https://decionis.com/llms.txt).**

## How it works

```mermaid
sequenceDiagram
    participant A as Agent or CI job
    participant G as AgentSafe (enforces)
    participant D as Decionis (decides)
    participant H as Named approver
    participant T as Target API

    A->>G: Proposed action
    G->>D: The exact action, with its evidence
    alt ALLOW
        D-->>G: Single-use execution grant
        G->>T: Forwarded once
    else ESCALATE
        D->>H: Request approval
        H-->>D: Approve or refuse
        D-->>G: A grant only if approved
        G->>T: Forwarded once, if granted
    else BLOCK
        D-->>G: No grant, with reason codes
        G-->>A: The action never runs
    end
    D-->>A: Signed Decision Dossier
```

1. **Intent.** An agent's tool call, a CI job step, a checkout or an API request says what it wants to do, before doing it.
2. **Decision.** Decionis evaluates that exact action against version-pinned policy: signals, then policy, then verdict. Decionis holds no policy of its own; it applies the rules your team authored, approved and versioned.
3. **Enforcement.** Your gateway (AgentSafe, Govern, the MCP gate or your own code) runs an allowed action once, on its grant, and nothing else. On the wire: `POST /v1/authority/enforce-and-bind` returns `{"status":"ALLOW","execution_token":"exec_tok_…","dossier_id":"dos_…"}`.
4. **Record.** Every verdict ships as an immutable, Ed25519-signed Decision Dossier. Fetch our published keys once, then verify any dossier offline, with [no account](https://decionis.com/verify/decision-dossiers?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery) and without running our code.

<details>
<summary><b>What a Decision Dossier looks like</b></summary>

An illustrative excerpt; [download and verify a real one](https://decionis.com/dossier-example?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery).

```json
{
  "dossier_id": "dos_example_7f92ac11",
  "action": "Vendor payment",
  "verdict": "ESCALATE",
  "reason": "CFO approval required",
  "policy_version": "finance_controls_v4.2",
  "signature": "ed25519:…"
}
```

</details>

## Community and contributing

- **Ask and share**: [AgentSafe Discussions](https://github.com/decionis/agentsafe/discussions) for questions, ideas and what you built.
- **First contribution**: [good first issues across Decionis](https://github.com/search?q=org%3Adecionis+label%3A%22good+first+issue%22+state%3Aopen&type=issues). Read the [contributing guide](https://github.com/decionis/.github/blob/master/CONTRIBUTING.md) and use the [issue templates](https://github.com/decionis/.github/tree/master/ISSUE_TEMPLATE).
- **Security**: found a vulnerability? Do not open a public issue. See the [security policy](https://github.com/decionis/.github/blob/master/SECURITY.md) or email [security@decionis.com](mailto:security@decionis.com).
- **Policy Exchange**: share and reuse policy templates on the [Policy Exchange](https://decionis.com/policy-exchange?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery).
- **Talk to us** about the hosted service or an integration: [contact](https://decionis.com/contact?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery).
- We follow the [Contributor Covenant Code of Conduct](https://github.com/decionis/.github/blob/master/CODE_OF_CONDUCT.md).

**What is open source.** AgentSafe, Govern, the MCP gate, the SDKs, Verify, Presence, Shield's SDKs and Steward are Apache-2.0. The hosted decision service is commercial. [What is open, and why](https://github.com/decionis/agentsafe/blob/master/OPEN-CORE.md).

---

<div align="center">

**[decionis.com](https://decionis.com/?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery)** · [Docs](https://decionis.com/docs?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery) · [Integrations](https://decionis.com/integrations?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery) · [Sandbox](https://decionis.com/sandbox?utm_source=github&utm_medium=org_readme&utm_campaign=dev_discovery)

<sub>EU AI Act Article 12 record-keeping mapped · © 2026 Decionis, Inc.</sub>

</div>

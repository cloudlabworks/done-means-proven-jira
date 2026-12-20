# Done Means Proven for Jira

A Forge app for Jira. A work item moves to Done only when the receipts written on it pass when they are re-run.

```
receipt: `http:https://staging.example.com/version | status=200 | contains=2.1.0`
receipt: `pr:https://github.com/acme/api/pull/42 | base=main`
```

```
PASS  [1] http:https://staging.example.com/version | status=200 | contains=2.1.0 -- HTTP 200, body contains the expected text (via GET staging.example.com)
FAIL  [2] pr:https://github.com/acme/api/pull/42 | base=main -- pull request is open, not merged (via github)
-> UNPROVEN: 1 of 2 receipts failed. The transition is refused.
```

Status: **deployed to the Forge development environment and installed on a developer site.** The validator refuses a Done transition without passing receipts and allows one with them. Not deployed to production yet, so there is no public installation link yet.

## Standalone verifier

The [Node library and CLI](src/receipt-verifier/README.md) install from a local
package tarball with no Forge dependencies or Atlassian account. Jira is the
first adapter; it calls the same library for its existing live receipt checks.
The standalone CLI checks trusted observations offline against an explicit
artifact, revision, and property; it does not change Jira transition semantics.

## What is in the app

| Module | Key | What it does |
| --- | --- | --- |
| `jira:workflowValidator` | `done-means-proven-validator` | Runs on a transition. Reads the description and the 50 newest comments, re-runs every receipt, and refuses the transition unless the verdict is PROVEN. Fails closed. |
| `rovo:agent` | `receipt-agent` | Explains a refused transition in plain words and drafts receipts. It may not call anything proven without running the check. |
| `action` | `check-receipts` | Re-runs the receipts on a work item and returns the verdict and one line per receipt. |
| `action` | `draft-receipts` | Turns links already in the work item into candidate receipt lines. Checks nothing, changes nothing. |

## Receipts

The grammar is the one from [prove-it-done](https://github.com/issaquahd/prove-it-done): `KIND:TARGET [ | key=value ]...`

| Kind | Target | PASS when | Options |
| --- | --- | --- | --- |
| `http:` | a public `http(s)` URL | a GET returns 2xx (or a status in `status`), and the body contains `contains` if given | `status=200[,204]`, `contains=TEXT`, `timeout=S` |
| `pr:` | a GitHub or Bitbucket Cloud pull request URL | the pull request is merged, into `base` if given | `base=BRANCH` |
| `commit:` | a commit hash | the commit exists in `repo`, and is on `branch` if given | `repo=github.com/owner/name`, `branch=REF` |
| `page:` | a Confluence page ID | the page exists, at `version` or at least `minversion` if given | `version=N`, `minversion=N` |
| `said:` | free text | never: printed as CLAIM and not counted | |

Every kind accepts `via=NAME` (names the instrument) and `proves=config` (the receipt reads what was written, not what the system does).

Verdict rules:

1. One FAIL makes the work item UNPROVEN. A check can only downgrade.
2. A check that errors or times out is a FAIL. A check that errors proves nothing.
3. PROVEN needs at least one passing receipt that is not `proves=config`.
4. `said:` lines and workstation kinds from prove-it-done (`cmd:`, `sh:`, `file:`, `dir:`) are shown and never counted.
5. `minInstruments` (default 1) sets how many distinct instruments the passing receipts must come from. Two URLs on one host are one instrument.

## Limits known today

- `pr:` and `commit:` read public repositories without credentials. Private repositories and the GitHub rate limit for shared addresses are not handled yet.
- `page:` is implemented in the verifier but not wired to Confluence in the Forge handler yet.
- `http:` receipts need the wildcard egress permission in `manifest.yml`, because the customer's URLs are not known in advance. Private addresses and non-public host names are refused in code.
- No configuration screen yet. `minInstruments` is read from the validator configuration when one exists.
- `forge lint` reports 0 errors and 1 warning: the wildcard egress above. Narrowing it needs customer-managed egress (`permissions.external.configurable.enabled`), which needs a configuration screen for admins to approve hosts and cannot be turned off again once deployed to production. It is planned together with the configuration screen.

## Develop

```sh
npm install
npm test          # 22 tests, no network
```

The verifier (`src/verifier/`) has no dependencies and takes `fetch` as an argument, so it runs under plain Node. `src/index.js` is the only file that imports `@forge/api`.

## Licence

MIT. See `LICENSE`.

# Devpost text draft (Codegeist 2026), 2026-11-28

Status: DRAFT. Every claim below is limited to what has run. Lines marked [PENDING] must be proven (or removed) before submit.

## Project name
Done Means Proven for Jira

## Elevator pitch
A Jira work item reaches Done only when the receipts written on it pass when they are re-run.

## Description
Teams close tickets on a claim: "deployed", "merged", "fixed". Done Means Proven turns the claim into a receipt that
the app re-runs at the moment of the transition. A receipt is one line on the work item, for example
`receipt: http:https://service.example.com/health | status=200`. If no receipt passes, or any receipt fails, the
transition to Done is refused with a plain message that says what to add.

Verified on a Jira Cloud developer site (2026-11-10): a work item with no receipts was refused (HTTP 400, status
stayed Backlog); a work item with two passing receipts from two different hosts moved to Done, and the app wrote the
verdict PROVEN with one result line per receipt to the work item.

A Rovo agent, Receipt Checker, explains a refused transition and drafts receipts from the links on a work item.
[PENDING: the agent's check-receipts action has not been run in a Rovo chat yet; it is listed in the Rovo agent catalog.]

## How it meets the technology requirement
Built on Forge (manifest with `jira:workflowValidator`, `rovo:agent` and two `action` modules), integrated with Jira
and Rovo. All app code was written from 2026-11-09, after the submission period started.

## Configuration instructions (for judges)
1. Install with the link below on a Jira Cloud site. [PENDING: production install link]
2. Project settings > Workflows > edit the workflow > select the transition to Done > Validators > Add validator >
   "Done means proven". Publish the workflow.
3. Open a work item with no receipts and move it to Done: the move is refused.
4. Add a line to the description, e.g. `receipt: http:https://www.atlassian.com | status=200`, and move it again:
   the move is allowed.
5. Optional: open Rovo chat, choose Receipt Checker, ask "Is DMP-2 proven done?". [PENDING]

## Category and bonus
Category: Apps for Software Teams. Bonus: Best Agents (rovo:agent + rovo actions). [PENDING agent run]

## Demo video
[PENDING: captioned screen recording, under 3 minutes, YouTube unlisted/public on Alex's go]

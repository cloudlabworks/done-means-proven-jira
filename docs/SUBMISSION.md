# Codegeist 2026 submission checklist

Deadline: Tue 2026-12-22 12:00 PT. The swag pack goes first come, first served to the first 300 entrants who submit
an eligible submission, and a submission can be edited until the deadline. So: submit a small app that is already
fully eligible, early, then improve it in place. Never withdraw and resubmit: whether that keeps the place in line is
unknown.

## Early eligible submission (staged by Sun 2026-11-22, submitted on Alex's go by Thu 2026-11-26; fallback no later than Sun 2026-12-06)

| Requirement (rules) | What we submit | State |
| --- | --- | --- |
| Forge app, at least one module, integrates with an Atlassian product | `jira:workflowValidator` on Jira, plus `rovo:agent` and two actions | code written, not deployed |
| Installation link for judges | `forge install` distribution link, tested on the developer site | needs the site |
| Full configuration instructions | add the validator to the Done transition; write one receipt; try the transition | to write after the first install |
| Demo video under 5 minutes on YouTube | captioned screen recording, no voice-over: refused transition, fixed receipt, allowed transition, agent explains | needs the site; publishing needs Alex's go |
| Text description | from `README.md` | draft exists |
| How it meets the technology requirement | module table from `README.md` | draft exists |
| Category and bonus write-ups | Apps for Software Teams; Best Agents | to write |

Before Alex is asked for his go, check the video and the text: no lab hostnames, no backend or security detail, no
money figures, no employer or partner names.

## Deploy rule

- Build and test in the Forge `development` environment. The judges' install link points at `production`.
- A production deploy needs passing tests and a passing install on the clean site.
- No production deploy from Tue 2026-12-22 12:00 PT until judging ends on 2027-02-03, except an approved break-fix.
- No payment method on the Developer Space. No Forge LLMs, no Containers: neither has a free allowance.

## Final (by Mon 2026-12-21)

- Confluence `page:` receipts wired in the handler.
- Configuration screen (Custom UI) for `minInstruments` and allowed hosts.
- `rovo:mcp` exposure, if the module is available to us; second bonus option.
- Install link tested on a second clean site. The link must keep working until judging ends (2027-02-03).
- Final video with voice-over.

## Open questions

- Do Rovo agents run on a free developer site? Decides the Best Agents bonus.
- Does Jira refuse or allow the transition when a validator function times out? We fail closed inside the function; the platform behaviour is unknown until tested.
- Forge CLI 15.1.0 warns on Node 26 ("supports 22.x or 24.x"). Install Node 24 if a command misbehaves.

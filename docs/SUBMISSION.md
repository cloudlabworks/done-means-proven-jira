# Codegeist 2026 submission checklist

Deadline: Tue 2026-12-22 12:00 PT. The first 300 eligible submissions get the swag pack, and a submission can be
edited until the deadline. So: submit a small eligible app early, then improve it in place.

## Early eligible submission (target: 7 days after the developer site exists, no later than Sun 2026-12-06)

| Requirement (rules) | What we submit | State |
| --- | --- | --- |
| Forge app, at least one module, integrates with an Atlassian product | `jira:workflowValidator` on Jira, plus `rovo:agent` and two actions | code written, not deployed |
| Installation link for judges | `forge install` distribution link, tested on the developer site | needs the site |
| Full configuration instructions | add the validator to the Done transition; write one receipt; try the transition | to write after the first install |
| Demo video under 5 minutes on YouTube | screen recording: refused transition, fixed receipt, allowed transition, agent explains | needs the site; publishing needs Alex's go |
| Text description | from `README.md` | draft exists |
| How it meets the technology requirement | module table from `README.md` | draft exists |
| Category and bonus write-ups | Apps for Software Teams; Best Agents | to write |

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

# Codegeist 2026: what an eligible submission needs

Read on 2026-11-15 from the official rules (https://codegeist2026.devpost.com/rules) and the overview page
(https://codegeist2026.devpost.com/). Where the rules and the overview differ in wording, the rules win.

## Dates (Pacific Time)

| What | When |
| --- | --- |
| Submission period | Tue 2026-10-27 09:00 to Tue 2026-12-22 12:00 |
| Judging | Tue 2027-01-05 13:00 to Wed 2027-02-03 17:00 |
| Winners announced | on or around Mon 2027-02-15 09:00 |

Drafts can be saved and changed until the end of the submission period (rules section 5). After that, no changes.

## Eligible submission: every item is required

| # | Requirement | Rules wording (section 4) | Our item |
| --- | --- | --- | --- |
| 1 | Forge app, integrates with at least one of Jira, Confluence, JSM, Bitbucket, Teamwork Graph, Rovo | "build an app using Atlassian's Forge platform and integrate with at least one Atlassian product or platform capability" | Jira validator, Rovo agent and actions |
| 2 | New, or updated in Forge after 2026-10-27, with a Forge manifest and at least one Forge module | "New & Existing" | new app, `manifest.yml` |
| 3 | One category | Apps for Software Teams, Apps for Business Teams, Apps for Specialized Industries | Apps for Software Teams |
| 4 | Installable in a judge's test environment through an installation link, runs consistently, works as shown in the video and the text | "Functionality", "Testing" | Forge production deploy, Distribution set to Sharing, link from the developer console |
| 5 | Demo video: under 5 minutes, shows the app working, public on YouTube, link in the form, no third-party trademarks or copyrighted music without permission | "Submission Requirements" | `video-shot-list.md` |
| 6 | All instructions to get the app working, with every configuration step and every integration to install | "Include all necessary instructions" | `install-and-config.md` |
| 7 | Text description of features and functionality | "Include a text description" | `description.md` |
| 8 | How the project meets the main technology requirement | "Explain how your project meets the main technology requirement" | `description.md`, section of that name |
| 9 | Category and bonus prizes selected, with any bonus write-up | "Select the Category and Bonus Prizes" | Best Agents, write-up in `description.md` |
| 10 | Original work, solely owned, open source allowed if licences are kept and the work builds on it | "Intellectual Property" | MIT, own code; the receipt grammar comes from prove-it-done (MIT, same author) |
| 11 | English | "Language Requirements" | yes |
| 12 | Every required field of the "Enter a Submission" form completed | "How To Enter" | exact custom fields: UNKNOWN until signed in to the form |

Installation link procedure (https://developer.atlassian.com/platform/forge/distribute-your-apps/#start-sharing-your-app):
deploy to the production environment, then developer console > the app > Distribution > Edit > Sharing, fill in the
app details, select the Atlassian apps (Jira only for us), save, copy the installation link. "Not sharing" apps can
be installed by contributors only, and "Sharing within organization" excludes judges, so the status must be Sharing.

## Bonus prize: Best Agents

Eligible: a Forge app with the `rovo:agent` module, the `rovo:agentConnector` module, or reusable `rovo:skill` and
`rovo:action` modules that other agents can invoke. Six prizes. Our app has `rovo:agent`.

A submission can win one grand prize and one bonus prize.

## Participation prize (swag)

Atlassian Developer Swag Pack, 300 in total, "first-come, first-serve basis to Entrants of Eligible Submissions ...
while supplies last (max 4 per Submission)". One per entrant however many submissions. The rules do not say how the
order is counted (first submit time or time of last edit); that is UNKNOWN, so submit once and edit in place.

## Judging

Stage one is pass/fail on fit with the theme and use of the required APIs. Stage two weighs five criteria equally:
Technological Implementation, Design, Potential Impact, Innovation/Idea, Presentation. Ties are broken in that order.

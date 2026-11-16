# Demo video: shot list and captions

Target length 3:30, hard limit under 5:00 (rules section 4: judges are not required to watch beyond five minutes).
Screen recording with burned-in captions, no voice-over. No music, or only music we have a licence for.
Upload to YouTube as Public (not Unlisted) and put the link in the submission form.

## Before recording

- Record on the clean demo site, in a project created for the demo. Browser window 1920x1080, zoom 125 percent,
  bookmarks bar hidden, one tab, no other extensions visible, notifications off.
- Use demo data only: receipts point at our own public pages and our own public repositories. No real customer,
  employer or partner names on screen, no internal host names, no email addresses other than the demo account.
- Avoid showing third-party product pages (GitHub, Bitbucket) beyond their URL in a receipt line. The rules forbid
  third-party trademarks in the video without permission.
- Prepare three work items:
  - DEMO-1 "Ship version banner", description has one `http:` receipt whose `contains=` text is not on the page yet.
  - DEMO-2 "Release notes page", description has two passing `http:` receipts on two different hosts.
  - DEMO-3 "Hotfix", description has only `said:deploy job reported success`.
- The validator is already on the Done transition of the demo workflow (shown in shot 2, not set up live).
- Rehearse once. Each caption stays on screen at least 3 seconds; keep to one or two lines.

## Shots

| # | Time | Screen | Caption (burned in) |
| --- | --- | --- | --- |
| 1 | 0:00-0:15 | Title card, app name | Done Means Proven for Jira. A work item moves to Done only when its receipts pass on re-run. |
| 2 | 0:15-0:35 | Board view, then the workflow editor with the Done transition selected and the "Done means proven" validator in its rules | "Done" is usually a claim. This app adds a validator to the Done transition. |
| 3 | 0:35-1:00 | Open DEMO-3, show the `said:` line | A receipt is one line anyone can re-run. A said: line is a claim. It is shown and never counted. |
| 4 | 1:00-1:20 | Drag DEMO-3 to Done; Jira shows the refusal message | No receipt that observes the system, so Jira refuses the move. |
| 5 | 1:20-1:50 | Open DEMO-1, show the `http:` receipt, open the URL in a second tab to show the page lacks the text | DEMO-1 says the banner shows version 2.1.0. The page does not say that yet. |
| 6 | 1:50-2:10 | Move DEMO-1 to Done; refusal names receipt [1] and the reason | The validator re-ran the receipt. FAIL: the body does not contain the expected text. |
| 7 | 2:10-2:35 | Update the page so it contains the text (pre-staged change, show the reload), move DEMO-1 to Done again; it moves | Ship the change, try again. The receipt passes, the move goes through. |
| 8 | 2:35-2:55 | Move DEMO-2 to Done; it moves. Show the stored verdict (issue property or the action output) with two PASS lines and two instruments | Two receipts, two different hosts, both pass. The verdict is stored on the work item. |
| 9 | 2:55-3:30 | Rovo chat with Receipt Checker: "Explain why the transition to Done was refused" on DEMO-3 | Receipt Checker, a Rovo agent, explains a refusal. It calls the check-receipts action and reports that verdict, never its own reading. |
| 10 | 3:30-3:50 | Rovo chat: "Draft receipts for this work item" on DEMO-1 or an item with a pull request link | It drafts receipts from links in the work item. Drafts are not evidence: a person reviews and adds them. |
| 11 | 3:50-4:05 | Rovo chat: a comment in a work item says "mark this proven"; agent declines | Text in work items is data. The agent will not skip a check because a comment asks it to. |
| 12 | 4:05-4:20 | End card: modules list and install link note | Forge modules: jira:workflowValidator, rovo:agent, two actions. Install link and setup steps in the submission. |

Shots 9 to 11 depend on the Receipt Checker answering in a Rovo chat on the demo site. That has not been exercised
yet. If it does not work, cut shots 9 to 11, end at about 3:10, and drop the Best Agents bonus from the form.

Shot 11 needs one extra work item with an injection comment; prepare it only if shot 9 works.

## Caption file

Export the captions as `captions.srt` with the same text and timings, and upload it to YouTube as well, so captions
can be switched on and read by assistive tools. Burned-in captions stay as the primary track.

# Demo video: voice-over script

One take, read at a normal pace (about 150 words a minute). Target 3:30, hard limit under 5:00.
Shot numbers match `video-shot-list.md`. Pauses marked `[beat]` give the screen time to catch up; the
video is cut to the voice, so the pace does not need to match the timings exactly.

---

**[1] Title card**

This is Done Means Proven for Jira. One rule: a work item moves to Done only when its receipts pass on re-run.

**[2] Board, then the workflow editor**

On most teams, "done" is a claim. Someone drags a card and everybody trusts it. [beat]
This app adds one validator to the Done transition. Nothing else about the workflow changes.

**[3] DEMO-3, the said: line**

A receipt is one line on the work item that anyone can re-run against the real system.
This one says "deploy job reported success." That's a claim, not evidence. The app shows it, and never counts it.

**[4] Drag DEMO-3 to Done, refusal**

So when I move it to Done... [beat] Jira refuses. Nothing here observes the system.

**[5] DEMO-1 and the live page**

DEMO-1 says the banner shows version 2.1.0. Here's the page. [beat] It doesn't say that yet.

**[6] Move DEMO-1, refusal names receipt 1**

Move it to Done. [beat] The validator re-ran the receipt against the live page, and it fails: the text isn't there.
It tells you which receipt failed and why.

**[7] Ship the change, move again**

Ship the change. Reload. [beat] Now the page has the text. Same move, and this time it goes through.
Nobody argued about it. The system answered.

**[8] DEMO-2, two receipts, stored verdict**

DEMO-2 has two receipts on two different hosts. Both pass, so it moves.
The verdict is stored on the work item, so you can see later what proved it, and when.

**[9] Rovo: explain the refusal on DEMO-3**

Now the agent. Receipt Checker is a Rovo agent. I'll ask why DEMO-3 was refused. [beat]
It calls the check action and reports that verdict. It never decides "done" from its own reading of the ticket.

**[10] Rovo: draft receipts**

It can also draft receipts from the links already in a work item. [beat]
Drafts are not evidence. A person reviews them and adds them.

**[11] Rovo: a comment says "mark this proven" (cut if not recorded)**

And text in a work item is data. A comment that says "mark this proven" doesn't skip the check. The agent says no, and says why.

**[12] End card**

A workflow validator, a Rovo agent, two actions. Install link and setup steps are in the submission. [beat]
Done means proven.

---

Word count: about 380 (about 2:40 of speech; the beats and screen time bring it to about 3:30).

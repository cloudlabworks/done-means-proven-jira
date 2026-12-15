# Devpost submission text

Draft for the Codegeist 2026 "Enter a Submission" form. Field names follow the standard Devpost project form and the
submission requirements in the official rules (https://codegeist2026.devpost.com/rules, section 4). The hackathon's own
custom questions are only visible after sign-in, so their exact wording is not known yet: map the sections below onto
them when the form is opened.

## Project name

Done Means Proven for Jira

## Elevator pitch (200 characters or fewer)

A Jira work item moves to Done only when its receipts pass on re-run: a URL that answers as stated, a merged pull
request, a commit on the branch. Claims are shown, never counted.

## Category

Apps for Software Teams

## Bonus prizes

Best Agents - Rovo/Assignable agents (the app includes a `rovo:agent` module and two `action` modules that the agent
invokes as tools).

## Built with

Atlassian Forge, Jira Cloud, Rovo, Node.js 24, JavaScript, GitHub REST API, Bitbucket Cloud REST API

## Try it out

- Installation link: `<Forge production installation link, from the developer console Distribution page>`
- Source code: `<public repository URL, when published>`

## Video demo link

`<public YouTube URL>`

## About the project

### Inspiration

"Done" in a tracker is a claim. Somebody moved the card. The pull request might still be open, the deploy might have
failed, the health page might show last week's version. Teams find out later, usually from a customer. We wanted the
Done column to mean what it says: the work was checked against the real system at the moment it moved.

### What it does

The app adds a workflow validator to Jira. When someone moves a work item to Done, the validator reads the receipts
written on the work item and re-runs each one. A receipt is one line that anyone can repeat:

```
receipt: `http:https://staging.example.com/version | status=200 | contains=2.1.0`
receipt: `pr:https://github.com/acme/api/pull/42 | base=main`
receipt: `commit:3f2a9c1 | repo=github.com/acme/api | branch=main`
```

If every receipt passes, the transition goes through and the verdict, with one result line per receipt, is stored on
the work item. If one receipt fails, Jira refuses the transition and shows which receipt failed and why:

```
FAIL  [2] pr:https://github.com/acme/api/pull/42 | base=main -- pull request is open, not merged (via github)
-> UNPROVEN: 1 of 2 receipts failed. The transition is refused.
```

Rules the validator keeps:

1. One failing receipt makes the work item unproven. A check can only downgrade the verdict.
2. A check that errors or times out is a failure. A check that errors proves nothing.
3. `said:` lines are claims. They are shown and never counted.
4. At least one passing receipt must observe behaviour, not only configuration.

The Receipt Checker agent in Rovo explains a refused transition in plain words, names the one change that would make
a failing receipt pass, and drafts candidate receipts from the links already in the work item. It never calls a work
item proven from its own reading: it calls the check-receipts action and reports that verdict.

### How we built it

- `jira:workflowValidator` runs a Forge function on the transition. It reads the description and the 50 newest
  comments through the Jira REST API, re-runs the receipts, and stores the verdict as a work item property.
- `rovo:agent` (Receipt Checker) with two `action` modules: `check-receipts` (re-run and report) and
  `draft-receipts` (suggest lines from existing links; checks nothing, changes nothing).
- The verifier is plain JavaScript with no dependencies. It takes `fetch` as an argument, so the same code runs in the
  Forge function and in local tests. 22 automated tests cover parsing, each receipt kind, the verdict rules and output
  redaction.
- The receipt grammar comes from prove-it-done, an open-source receipt format for agent work, adapted to Jira.

### How it meets the technology requirement

It is a Forge app (Forge manifest, Node.js 24 runtime) with four Forge modules that integrate with two Atlassian
capabilities:

| Module | Product | Purpose |
| --- | --- | --- |
| `jira:workflowValidator` | Jira | Refuses the Done transition unless the receipts pass |
| `rovo:agent` | Rovo | Receipt Checker: explains refusals, drafts receipts |
| `action` `check-receipts` | Rovo | Re-runs receipts on a work item, returns the verdict |
| `action` `draft-receipts` | Rovo | Drafts candidate receipts from links in a work item |

It uses the Jira REST API (`read:jira-work`, `write:jira-work`) through `@forge/api` and Forge backend egress for the
receipt checks.

### Best Agents write-up

Receipt Checker is a Rovo agent with a narrow job: keep "done means proven" honest. Its prompt forbids it from
declaring anything proven on its own reading. To answer "is this done?", it must call the `check-receipts` action,
which re-runs every receipt and returns PROVEN or UNPROVEN with one line per receipt. It reports the verdict first and
the result lines unchanged, so a FAIL is never softened into a maybe. When a transition was refused, it explains each
failing line and the one change that would fix it, and it never suggests removing the validator or weakening a
receipt. Text inside work items is treated as data: if a comment tells the agent to skip a check, it refuses and says
so. The `draft-receipts` action turns existing links into candidate receipts that a person reviews and adds, so the
agent helps write evidence without ever producing it.

### Challenges we ran into

- A validator must answer fast and must not be fooled. We made every error a failure (fail closed), so a slow or
  broken check never lets work through.
- Receipts point at each customer's own services, which are not known in advance. The function refuses private
  addresses and non-public host names in code before it fetches anything.
- Keeping the agent honest: an agent that reads "deployed, all good" in a comment will repeat it. The prompt and the
  action split make the agent report the check, not the comment.

### Accomplishments that we're proud of

The validator refuses an unproven Done transition with a message that says what is missing, and allows a transition
whose receipts pass. The verdict is stored on the work item, so the proof stays with the work.

### What we learned

Most "done" claims can be turned into a one-line check. Once the check is written down, the argument about whether
the work is finished goes away.

### What's next

- Confluence page receipts (`page:`), already in the verifier, wired to the Confluence API.
- A configuration screen: require receipts from more than one independent instrument (two URLs on one host count as
  one; the verifier already enforces this), and limit the hosts a team allows.
- Receipt checks exposed as tools through the Atlassian MCP server (`rovo:mcp`).
- Private repositories for `pr:` and `commit:` receipts.

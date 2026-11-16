# Install and configure (for judges)

Time needed: about 10 minutes. You need site admin rights on a Jira Cloud site. Rovo must be on for the site to try
the Receipt Checker agent; the validator works without Rovo.

## 1. Install the app

1. Open the installation link: `<Forge production installation link>`.
2. Choose your site and select **Jira**, then **Get app** (the label can differ slightly).
3. Review the permissions and approve:
   - Read and write Jira work items: to read receipts from the description and comments, and to store the verdict
     as a work item property.
   - Fetch from external domains, including all domains: `http:` receipts point at your team's own services, which
     the app cannot know in advance. The app sends one GET request to the URL in each `http:` receipt, with no
     request body and no Jira data, and refuses private IP addresses and non-public host names before it fetches.

## 2. Add the validator to the Done transition

Use a test project, so no real workflow changes.

1. Create a company-managed Software project (any template), for example key `DMP`.
2. Go to **Project settings** > **Workflows**, and edit the workflow used by the project.
3. Select the transition into **Done** (or the transition named "Done" from "Any status").
4. Open **Rules** > **Add rule**, choose **Validate details**, then choose **Done means proven** from the list of app
   validators. Save the rule, then **Update workflow** (or **Publish**).

<!-- Verify each label on the clean site before submitting; record the team-managed path or drop it. -->

## 3. Try a refused transition

1. Create a work item with no receipt in its description.
2. Move it to **Done**. Jira refuses the move and shows:
   `Done means proven: no receipts found. Add a line such as "receipt: http:https://service.example.com/health | status=200" to the description or a comment, then try again.`

## 4. Try a failing receipt, then a passing one

1. Create a work item with this line in the description:

   ```
   receipt: `http:https://example.com | contains=this text is not on the page`
   ```

2. Move it to **Done**. Jira refuses the move and names the failing receipt.
3. Edit the line to:

   ```
   receipt: `http:https://example.com | status=200 | contains=Example Domain`
   ```

4. Move it to **Done**. The move goes through. The verdict is stored on the work item in the property
   `done-means-proven`.

## 5. Try the Receipt Checker agent (Rovo)

1. Open Rovo chat and select **Browse agents** > **Receipt Checker**.
2. Ask: `Is DMP-2 proven done?` (use the key of the work item from step 4). The agent calls the Check receipts
   action and reports PROVEN or UNPROVEN with one line per receipt.
3. Ask: `Explain why the transition to Done was refused for DMP-1`.
4. Ask: `Draft receipts for DMP-1` on a work item that has a link to a public pull request or web page. The drafts are
   suggestions only: nothing is checked and nothing is written to the work item.

## Receipt reference

| Kind | Example | Passes when |
| --- | --- | --- |
| `http:` | `http:https://example.com/version \| status=200 \| contains=2.1.0` | a GET returns the status (default any 2xx) and the body contains the text |
| `pr:` | `pr:https://github.com/owner/repo/pull/42 \| base=main` | the public pull request (GitHub or Bitbucket Cloud) is merged, into `base` if given |
| `commit:` | `commit:3f2a9c1 \| repo=github.com/owner/repo \| branch=main` | the commit exists in the public repository, on `branch` if given |
| `said:` | `said:deploy job reported success` | never: shown as a claim, not counted |

Write each receipt on its own line as `receipt: ` followed by the spec in backticks, in the description or in a
comment. The validator reads the description and the 50 newest comments.

## Known limits

- `pr:` and `commit:` work with public repositories only.
- A work item with more than 10 receipts is refused, not checked in part.
- No configuration screen yet: the validator requires one passing receipt that observes behaviour.

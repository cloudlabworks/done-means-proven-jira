# Public-content check

Run before each publication of the Devpost text, the video, or the repository:

```sh
docs/submission/public-check.sh <patterns-file-outside-the-repo>
```

The script checks every tracked file for em and en dashes, secret-shaped strings, Atlassian site names, private host
names and private IP addresses outside the tests, and money figures. The patterns file adds names that must not be
published (lab host names, employer and partner names); keep it outside the repository.

## Manual checks (the script cannot see these)

- [ ] Devpost form text pasted from `description.md` without edits that add names, figures or host names.
- [ ] Video: no browser tabs, bookmarks, notifications, email addresses or site URLs other than the demo site.
- [ ] Video: no third-party product pages beyond URLs in receipt lines; no music without a licence.
- [ ] Video captions file passes the same script (copy `captions.srt` into the repo before the run, or grep it).
- [ ] Installation link is the production link, and was tested on a clean site that was not used for development.
- [ ] No backend, security or infrastructure detail beyond what the install permissions screen shows.

## Result on 2026-11-15 (branch submission-prep-20261115)

```
PASS  em or en dash
PASS  secret-shaped strings
PASS  Atlassian site names
PASS  money figures
PASS  private host names outside tests
PASS  private IP addresses outside tests
FAIL  extra patterns
docs/ALEX-SETUP.md (lines 13, 14, 20, 22): internal tool and assistant names
```

Action before the repository is published: move `docs/ALEX-SETUP.md` out of the repository (it is a one-time setup
note for the owner, and its steps are done), and reword "Alex's go" in `docs/SUBMISSION.md`, or keep
`docs/SUBMISSION.md` private as well. The submission files in this folder pass.

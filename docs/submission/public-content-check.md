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

## Result on 2026-12-14 (before the repository was made public)

```
PASS  em or en dash
PASS  secret-shaped strings
PASS  Atlassian site names
PASS  money figures
PASS  private host names outside tests
PASS  private IP addresses outside tests
PASS  extra patterns (kept outside the repository)
```

The owner setup note and the internal submission checklist were removed before publication.

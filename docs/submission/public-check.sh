#!/bin/sh
# Public-content check for anything that leaves this repository: the Devpost text, the video captions and the repo.
# Usage: docs/submission/public-check.sh [extra-patterns-file]
# The optional file holds one extended regex per line for names that must not appear in public (lab host names,
# employer and partner names). Keep that file outside the repository, so the names themselves are not published.
set -u
cd "$(dirname "$0")/../.." || exit 2

files=$(git ls-files | grep -v '^package-lock.json$' | grep -v '^docs/submission/public-check.sh$')
status=0

check() {
  label=$1
  shift
  hits=$(printf '%s\n' $files | xargs grep -nIE "$@" 2>/dev/null)
  if [ -n "$hits" ]; then
    printf 'FAIL  %s\n%s\n' "$label" "$hits"
    status=1
  else
    printf 'PASS  %s\n' "$label"
  fi
}

# Em and en dashes (house style for public text).
dashes=$(printf '%s\n' $files | xargs perl -CSD -ne 'print "$ARGV:$.: $_" if /\x{2014}|\x{2013}/; close ARGV if eof' 2>/dev/null)
if [ -n "$dashes" ]; then printf 'FAIL  em or en dash\n%s\n' "$dashes"; status=1; else printf 'PASS  em or en dash\n'; fi

check 'secret-shaped strings' -e '(ghp|gho|ghs|github_pat)_[A-Za-z0-9_]{20,}' -e 'ATATT[A-Za-z0-9_=-]{20,}' \
  -e 'AKIA[0-9A-Z]{16}' -e '-----BEGIN [A-Z ]*PRIVATE KEY-----' -e 'xox[abpr]-[A-Za-z0-9-]{10,}'
check 'Atlassian site names' -e '[a-z0-9-]+\.atlassian\.net'
# Money: $12, $1.5, $3k, 40 USD. A lone $1 is a regex back-reference in src/, not money.
check 'money figures' -e '\$[0-9]{2,}' -e '\$[0-9][,.][0-9]' -e '\$[0-9]+ ?[kKmM]\b' -e '[0-9] ?USD\b'
# Private addresses and host names are expected in the tests that prove they are refused.
files_no_tests=$(printf '%s\n' $files | grep -v '^test/')
hosts=$(printf '%s\n' $files_no_tests | xargs grep -nIE 'https?://[a-z0-9.-]+\.(lan|local|internal|home|corp|ts\.net)\b' 2>/dev/null)
if [ -n "$hosts" ]; then printf 'FAIL  private host names outside tests\n%s\n' "$hosts"; status=1; else printf 'PASS  private host names outside tests\n'; fi
ips=$(printf '%s\n' $files_no_tests | xargs grep -nIE '\b(10\.[0-9]+\.[0-9]+\.[0-9]+|192\.168\.[0-9]+\.[0-9]+|172\.(1[6-9]|2[0-9]|3[01])\.[0-9]+\.[0-9]+)\b' 2>/dev/null)
if [ -n "$ips" ]; then printf 'FAIL  private IP addresses outside tests\n%s\n' "$ips"; status=1; else printf 'PASS  private IP addresses outside tests\n'; fi

if [ $# -ge 1 ]; then
  check 'extra patterns' -i -f "$1"
fi

exit $status

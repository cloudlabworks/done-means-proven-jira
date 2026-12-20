# Offline target-bound verifier (development preview)

Node.js 22 or later. No npm install, Atlassian account, network, or shell receipts.

    node bin/verify-receipts.js demo/offline/requirement.json demo/offline/matching.json
    node bin/verify-receipts.js demo/offline/requirement.json demo/offline/wrong-target.json
    node bin/verify-receipts.js demo/offline/requirement.json demo/offline/missing.json

The first command returns PROVEN (0); the next two return UNPROVEN (1).
Unreadable files or invalid JSON return UNPROVEN (2). Library entry:
`verifyOffline(requirement, observations)` in `src/verifier/offline.js`.

Use only a requirement supplied by the task owner and observations supplied by
a trusted collector. The verifier compares canonical artifact, revision, and
property IDs literally. A mismatched observation cannot earn credit. A matching
failure, invalid row, or missing observation prevents a PROVEN verdict.
The verifier does not authenticate or re-run the collector. Do not use agent-authored
JSON as proof. This preview does not change the submitted Forge app.

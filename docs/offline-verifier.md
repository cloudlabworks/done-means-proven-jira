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

## Two workflows, one verifier

```sh
node src/receipt-verifier/demo/workflows/run.js
```

Six JSON lines: one matching check, one passing check on a stale revision, and
one injected collector timeout for each workflow. A green check on stale bytes
or a timeout is UNPROVEN even when the artifact ID is correct.

- **Release:** read a synthetic payload and check its readiness marker. This
  proves only the marker on the intended payload, not that a package installed.
- **Animation:** read a synthetic frame sequence and compare its first frame to
  the approved still. This is not video generation, a provenance attestation,
  or a visual quality check. Human visual review remains separate.

Each adapter records the revision of the bytes it actually inspected. The
requirement is set independently. The same `verifyOffline` call evaluates both;
it does not trust a passing check unless artifact, revision, and property match.

## Real clips with a trusted render manifest

```sh
node src/receipt-verifier/demo/workflows/render-manifest.js CLIP STILL EXPECTED_CLIP_SHA256 TRUSTED_MANIFEST_JSON
```

Supply the intended clip digest from an independent task or release record. The
trusted render runner records `{"version":1,"inputSha256":"...","outputSha256":"..."}`
using lowercase hex digests of the exact input supplied and the produced
output. Keep it under the runner's control. An unsigned sidecar from an
untrusted source proves nothing; this command does not authenticate it.
Do not retrofit missing render-time digests. The command reports clip identity
and lineage separately and never decides visual quality. Exit 0 means PROVEN,
1 means UNPROVEN, and 2 means an input could not be processed.

## Read-only CI pilot: the actual npm tarball

Run from the repo root with Node.js 22 or later:

```sh
node scripts/verify-package-receipt.mjs
```

GitHub's **Package receipt** workflow runs the same check. The package job
does not need credentials, starts no service, and installs the local tarball
offline with lifecycle scripts disabled. It checks the installed CLI on
matching, wrong-target, and missing evidence. The planned revision comes from
npm's build-time tarball digest; the observation comes from reading the tarball
actually passed to the clean install. The verifier must accept the exact build
and reject that passing receipt for different bytes under the same name.

This checks artifact binding inside one trusted CI job. It does not authenticate
an outside collector, attest a later deployment, or protect against a change to
the workflow or verifier itself. Review changes to those files before trusting it
as a release gate. The pilot does not publish or deploy anything.

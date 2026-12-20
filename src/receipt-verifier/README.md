# Done Means Proven

A dependency-free Node.js library and offline CLI for receipt verification.
Requires Node.js 22 or newer. Jira is an adapter, not a dependency.

## Install from source or tarball

From the checkout root, build the package with `npm pack ./src/receipt-verifier`.
Then in your own Node project:

```sh
npm install --offline --no-audit --no-fund /path/to/done-means-proven-0.1.0.tgz
./node_modules/.bin/done-means-proven \
  node_modules/done-means-proven/demo/requirement.json \
  node_modules/done-means-proven/demo/matching.json
```

Use `wrong-target.json` or `missing.json` instead of `matching.json` to see a
rejection. The command emits one JSON verdict. Exit codes: 0 PROVEN, 1 UNPROVEN
(including invalid receipt schema), 2 UNPROVEN (usage, unreadable input, or invalid JSON).

## Library

```js
import { verifyOffline } from 'done-means-proven';

const target = { artifact: 'backup-prod', revision: 'r1', property: 'restore-test' };
const result = verifyOffline(target, [{ ...target, passed: true }]);
console.log(result.verdict); // PROVEN
```

The task owner supplies the requirement and a trusted collector supplies the
observations. IDs must already be canonical. The verifier binds the artifact,
revision, and property exactly. A matching failure, malformed row, or missing
matching observation prevents a PROVEN verdict. The CLI performs no network
requests and runs no receipt-supplied commands. It does not authenticate the
collector or re-run observations; agent-authored evidence is not proof.

For live legacy receipt strings, the package also exports `parseReceipt`,
`extractReceipts`, and `verifyReceipts(specs, deps, settings)`. The consuming
adapter must provide an appropriate fetch policy and any Confluence lookup.
The Jira adapter continues to use that legacy interface; target-bound
verification is an explicit, separate interface.

### Two offline workflows

The package includes a six-case release/animation example. From a checkout, run
`node src/receipt-verifier/demo/workflows/run.js`. From a project with the package
installed, run `node node_modules/done-means-proven/demo/workflows/run.js`.
Both synthetic adapters send the same receipt shape to `verifyOffline`.
Each demonstrates a match, a passing check on a stale revision, and an injected
timeout. The animation example checks a toy frame sequence, not visual quality.

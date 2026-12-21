import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { verifyOffline } from '../src/verifier/offline.js';

const requirement = { artifact: 'backup-prod', revision: 'r1', property: 'restore' };
const good = { ...requirement, passed: true };
const verdict = (observations) => verifyOffline(requirement, observations).verdict;

test('accepts a passing observation of the exact requirement', () => {
  assert.equal(verdict([good]), 'PROVEN');
});

for (const field of Object.keys(requirement)) {
  test('rejects a different ' + field, () => {
    assert.equal(verdict([{ ...good, [field]: 'different' }]), 'UNPROVEN');
  });
}

test('fails closed on missing, malformed, conflicting, and oversized observations', () => {
  for (const rows of [[], null, [good, { ...good, passed: 'true' }], [good, { ...good, passed: false }], Array(101).fill(good)]) {
    assert.equal(verdict(rows), 'UNPROVEN');
  }
  assert.equal(verifyOffline({ ...requirement, revision: '' }, [good]).verdict, 'UNPROVEN');
});

test('CLI reports verdicts and machine-readable exit codes', () => {
  const cwd = fileURLToPath(new URL('..', import.meta.url));
  for (const [file, code] of [['matching', 0], ['wrong-target', 1], ['missing', 1], ['absent', 2]]) {
    const proc = spawnSync(process.execPath, ['bin/verify-receipts.js', 'demo/offline/requirement.json', 'demo/offline/' + file + '.json'], { cwd, encoding: 'utf8' });
    assert.equal(proc.status, code, proc.stderr);
    assert.equal(JSON.parse(proc.stdout).verdict, code ? 'UNPROVEN' : 'PROVEN');
  }
});

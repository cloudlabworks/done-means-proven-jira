import { test } from 'node:test';
import { deepEqual, equal } from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { verifyOffline } from '../src/receipt-verifier/index.js';
import { animate, animationAdapter } from '../src/receipt-verifier/demo/workflows/adapters.js';

test('the same verifier accepts matching checks, rejects stale passes, and leaves timeouts unproven', () => {
  const script = fileURLToPath(new URL('../src/receipt-verifier/demo/workflows/run.js', import.meta.url));
  const rows = execFileSync(process.execPath, [script], { encoding: 'utf8' }).trim().split('\n').map(JSON.parse);
  deepEqual(rows.map(r => r.workflow), ['release', 'release', 'release', 'animation', 'animation', 'animation']);
  for (const group of [rows.slice(0, 3), rows.slice(3)]) {
    const [matching, stale, timeout] = group;
    deepEqual(group.map(r => r.scenario), ['matching', 'stale', 'timeout']);
    deepEqual(group.map(r => r.verdict), ['PROVEN', 'UNPROVEN', 'UNPROVEN']);
    for (const row of group) equal(verifyOffline(row.requirement, row.observations).verdict, row.verdict);
    equal(stale.observations[0].passed, true);
    equal(stale.observations[0].artifact, stale.requirement.artifact);
    equal(stale.observations[0].property, stale.requirement.property);
    equal(stale.reason, 'no observation matches the exact requirement');
    equal(timeout.collector, 'timeout');
    deepEqual(timeout.observations, []);
  }
});

test('a clip can be the requested revision and still fail the approved-still check', async () => {
  const approvedStill = { character: 'Lumen', palette: 'teal' };
  const clip = animate({ ...approvedStill, palette: 'orange' }, 'Scene 2');
  const artifact = 'lumen-clip';
  const adapter = animationAdapter({ expectedArtifact: artifact, intendedClip: clip, approvedStill });
  const receipt = await adapter.collect(async () => ({ artifact, bytes: clip }), new AbortController().signal);
  equal(receipt.revision, adapter.requirement.revision);
  equal(receipt.passed, false);
  equal(verifyOffline(adapter.requirement, [receipt]).reason, 'a matching observation failed');
});

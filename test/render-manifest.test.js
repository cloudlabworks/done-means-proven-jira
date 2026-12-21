import { test } from 'node:test';
import { equal } from 'node:assert/strict';
import { verifyRender } from '../src/receipt-verifier/demo/workflows/render-manifest.js';

test('trusted render manifest must bind both digests and the requested clip revision', () => {
  const expectedClip = 'a'.repeat(64);
  const approvedStill = 'b'.repeat(64);
  const other = 'c'.repeat(64);
  const manifest = { version: 1, inputSha256: approvedStill, outputSha256: expectedClip };
  const baseline = { expectedClip, actualClip: expectedClip, approvedStill, manifest };
  equal(verifyRender(baseline).verdict, 'PROVEN');
  for (const changed of [{ approvedStill: other }, { actualClip: other },
    { expectedClip: other }, { manifest: {} }, { manifest: { ...manifest, version: 2 } }]) {
    equal(verifyRender({ ...baseline, ...changed }).verdict, 'UNPROVEN');
  }
  equal(verifyRender({ ...baseline, manifest: {} }).clipMatchesExpected, true);
});

import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { verifyOffline } from '../../index.js';

const digest = /^[a-f0-9]{64}$/;
export async function sha256(path) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest('hex');
}

export function verifyRender({ expectedClip, actualClip, approvedStill, manifest }) {
  if (![expectedClip, actualClip, approvedStill].every(v => typeof v === 'string' && digest.test(v))) {
    throw new TypeError('Expected lowercase SHA-256 digests for clip and still');
  }
  const property = 'trusted-manifest-binds-approved-still';
  const requirement = { artifact: 'animation-clip', revision: 'sha256:' + expectedClip, property };
  const complete = manifest?.version === 1 &&
    [manifest?.inputSha256, manifest?.outputSha256].every(v => typeof v === 'string' && digest.test(v));
  const observations = complete ? [{
    artifact: 'animation-clip', revision: 'sha256:' + actualClip, property,
    passed: manifest.inputSha256 === approvedStill && manifest.outputSha256 === actualClip,
  }] : [];
  return {
    clipMatchesExpected: actualClip === expectedClip,
    manifestStatus: !complete ? 'missing-or-invalid-digests' : observations[0].passed ? 'matches-files' : 'digest-mismatch',
    requirement, observations, ...verifyOffline(requirement, observations),
    visualReview: 'not assessed',
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length !== 6) throw new Error('Usage: node render-manifest.js CLIP STILL EXPECTED_CLIP_SHA256 TRUSTED_MANIFEST_JSON');
    const [clip, still, expectedClip, manifestPath] = process.argv.slice(2);
    const [actualClip, approvedStill, manifest] = await Promise.all([
      sha256(clip), sha256(still), readFile(manifestPath, 'utf8').then(JSON.parse),
    ]);
    const result = verifyRender({ expectedClip, actualClip, approvedStill, manifest });
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.verdict === 'PROVEN' ? 0 : 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}

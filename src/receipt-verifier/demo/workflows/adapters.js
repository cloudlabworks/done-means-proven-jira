import { createHash } from 'node:crypto';

const revision = (bytes) => 'sha256:' + createHash('sha256').update(bytes).digest('hex');

export function releaseAdapter({ expectedArtifact, intendedPayload, marker }) {
  const property = 'contains-release-marker';
  return {
    requirement: { artifact: expectedArtifact, revision: revision(intendedPayload), property },
    async collect(readArtifact, signal) {
      const { artifact, bytes } = await readArtifact(signal);
      signal.throwIfAborted();
      return { artifact, revision: revision(bytes), property, passed: bytes.includes(marker) };
    },
  };
}

export function animate(still, caption) {
  // Toy frame sequence, not a video renderer. The first frame embeds the source still.
  return JSON.stringify({ frames: [still, { ...still, caption }] });
}

export function animationAdapter({ expectedArtifact, intendedClip, approvedStill }) {
  const property = 'starts-from-approved-still';
  return {
    requirement: { artifact: expectedArtifact, revision: revision(intendedClip), property },
    async collect(readArtifact, signal) {
      const { artifact, bytes } = await readArtifact(signal);
      signal.throwIfAborted();
      const { frames } = JSON.parse(bytes);
      const first = Array.isArray(frames) && frames[0];
      const passed = Boolean(first && Object.keys(first).length === Object.keys(approvedStill).length &&
        Object.entries(approvedStill).every(([key, value]) => Object.hasOwn(first, key) && first[key] === value));
      return { artifact, revision: revision(bytes), property, passed };
    },
  };
}

export async function observe(adapter, readArtifact, signal) {
  try {
    return { observations: [await adapter.collect(readArtifact, signal)], collector: 'completed' };
  } catch (error) {
    if (error?.name === 'TimeoutError') return { observations: [], collector: 'timeout' };
    throw error;
  }
}

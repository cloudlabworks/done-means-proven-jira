import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifyOffline } from '../../index.js';
import { animate, animationAdapter, observe, releaseAdapter } from './adapters.js';

const approvedStill = { character: 'Lumen', silhouette: 'round', palette: 'teal' };
const clip = animate(approvedStill, 'Scene 2');
const payload = 'app=demo\nready=true\nversion=2\n';
const workflows = [
  {
    workflow: 'release', artifact: 'demo-package',
    adapter: releaseAdapter({ expectedArtifact: 'demo-package', intendedPayload: payload, marker: 'ready=true' }),
    current: payload, stale: 'app=demo\nready=true\nversion=1\n',
  },
  {
    workflow: 'animation', artifact: 'lumen-clip',
    adapter: animationAdapter({ expectedArtifact: 'lumen-clip', intendedClip: clip, approvedStill }),
    current: clip, stale: animate(approvedStill, 'Scene 1'),
  },
];

const root = await mkdtemp(join(tmpdir(), 'dmp-workflows-'));
try {
  for (const { workflow, artifact, adapter, current, stale } of workflows) {
    const latest = join(root, workflow + '-current');
    const previous = join(root, workflow + '-previous');
    await writeFile(latest, current);
    await writeFile(previous, stale);
    for (const [scenario, path] of [['matching', latest], ['stale', previous], ['timeout', latest]]) {
      const controller = new AbortController();
      // Inject the same signal as an expired collector deadline, without a wall-clock race.
      if (scenario === 'timeout') controller.abort(new DOMException('Injected deadline', 'TimeoutError'));
      const readArtifact = async (signal) => {
        signal.throwIfAborted();
        return { artifact, bytes: await readFile(path, { encoding: 'utf8', signal }) };
      };
      const { requirement } = adapter;
      const { observations, collector } = await observe(adapter, readArtifact, controller.signal);
      console.log(JSON.stringify({ workflow, scenario, collector, requirement, observations,
        ...verifyOffline(requirement, observations) }));
    }
  }
} finally {
  // Only the fresh directory and the synthetic files made by this script.
  await rm(root, { recursive: true, force: true });
}

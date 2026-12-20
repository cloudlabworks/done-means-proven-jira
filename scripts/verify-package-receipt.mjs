import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyOffline } from '../src/receipt-verifier/offline.js';

const work = await mkdtemp(join(tmpdir(), 'dmp-package-'));
const source = fileURLToPath(new URL('../src/receipt-verifier/', import.meta.url));
const pkg = JSON.parse(await readFile(join(source, 'package.json'), 'utf8'));

function run(command, args, status = 0) {
  const result = spawnSync(command, args, { cwd: work, encoding: 'utf8', timeout: 60_000 });
  if (result.error) throw result.error;
  assert.equal(result.status, status, result.stderr || result.stdout);
  return result.stdout;
}

function report(label, decision) {
  console.log(JSON.stringify({ label, ...decision }));
}

try {
  const [build] = JSON.parse(run('npm', ['pack', '--json', '--offline', '--ignore-scripts', source]));
  const filename = `${pkg.name}-${pkg.version}.tgz`;
  assert.equal(build.filename, filename);
  assert.match(build.integrity, /^sha512-[A-Za-z0-9+/]{86}==$/);
  const requirement = {
    artifact: filename,
    revision: Buffer.from(build.integrity.slice('sha512-'.length), 'base64').toString('hex'),
    property: 'offline-install-and-cli-smoke'
  };

  const tarball = join(work, filename);
  const digest = async () => createHash('sha512').update(await readFile(tarball)).digest('hex');
  const before = await digest();
  await writeFile(join(work, 'package.json'), '{"private":true}\n');
  run('npm', ['install', '--prefix', work, '--bin-links=true', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', tarball]);
  const demo = join(work, 'node_modules', pkg.name, 'demo');
  const cli = join(work, 'node_modules', '.bin', 'done-means-proven');
  for (const [fixture, exit, verdict] of [
    ['matching', 0, 'PROVEN'],
    ['wrong-target', 1, 'UNPROVEN'],
    ['missing', 1, 'UNPROVEN']
  ]) {
    const output = run(process.execPath, [cli, join(demo, 'requirement.json'), join(demo, fixture + '.json')], exit);
    assert.equal(JSON.parse(output).verdict, verdict);
  }
  const after = await digest();
  assert.equal(after, before, 'Tarball changed during the smoke test');
  const receipt = { artifact: filename, revision: after, property: 'offline-install-and-cli-smoke', passed: true };

  const exact = verifyOffline(requirement, [receipt]);
  report('exact tarball', exact);
  assert.equal(exact.verdict, 'PROVEN');

  // Ask for a different revision of the same named artifact. The real passing
  // receipt above must not earn credit for the altered bytes.
  const altered = createHash('sha512').update(await readFile(tarball)).update('\n').digest('hex');
  const wrong = verifyOffline({ ...requirement, revision: altered }, [receipt]);
  report('different tarball bytes', wrong);
  assert.equal(wrong.verdict, 'UNPROVEN');
} finally {
  await rm(work, { recursive: true, force: true });
}

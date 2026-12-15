import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyReceipts, errorMessage, formatMarkdownLine } from '../src/verifier/verify.js';
import { suggestReceipts, claimLines } from '../src/verifier/suggest.js';
import { redact } from '../src/verifier/redact.js';

// A fetch stand-in: routes is { url: { status, body, json } | Error | function }.
function fakeFetch(routes) {
  const calls = [];
  const fn = async (url) => {
    calls.push(url);
    const hit = routes[url];
    if (hit === undefined) return { status: 404, text: async () => '', json: async () => ({}) };
    if (hit instanceof Error) throw hit;
    return {
      status: hit.status ?? 200,
      text: async () => hit.body ?? '',
      json: async () => hit.json ?? {},
    };
  };
  fn.calls = calls;
  return fn;
}

const PR_API = 'https://api.github.com/repos/o/r/pulls/7';
const HEALTH = 'https://svc.example.com/health';

test('PROVEN: one behaviour receipt passes', async () => {
  const fetch = fakeFetch({ [HEALTH]: { status: 200, body: 'ok 2.1.0' } });
  const out = await verifyReceipts([`http:${HEALTH} | status=200 | contains=2.1.0`], { fetch });
  assert.equal(out.verdict, 'PROVEN');
  assert.match(out.lines[0], /^PASS  \[1\] .* -- HTTP 200, body contains the expected text \(via GET svc\.example\.com\)$/);
});

test('UNPROVEN: no receipts', async () => {
  const out = await verifyReceipts([], { fetch: fakeFetch({}) });
  assert.equal(out.verdict, 'UNPROVEN');
  assert.equal(out.reason, 'no receipts found');
  assert.match(errorMessage(out), /Add a line such as/);
});

test('UNPROVEN: a self-report alone never counts', async () => {
  const out = await verifyReceipts(['said:the deploy job reported success'], { fetch: fakeFetch({}) });
  assert.equal(out.verdict, 'UNPROVEN');
  assert.match(out.lines[0], /^CLAIM/);
});

test('one FAIL downgrades the work item even when another receipt passes', async () => {
  const fetch = fakeFetch({
    [HEALTH]: { status: 503 },
    [PR_API]: { json: { merged: true, base: { ref: 'main' } } },
  });
  const out = await verifyReceipts([`pr:https://github.com/o/r/pull/7`, `http:${HEALTH} | status=200`], { fetch });
  assert.equal(out.verdict, 'UNPROVEN');
  assert.equal(out.reason, '1 of 2 receipts failed');
  assert.match(errorMessage(out), /HTTP 503, expected 200/);
});

test('wrong body text fails', async () => {
  const fetch = fakeFetch({ [HEALTH]: { status: 200, body: 'ok 2.0.9' } });
  const out = await verifyReceipts([`http:${HEALTH} | contains=2.1.0`], { fetch });
  assert.equal(out.verdict, 'UNPROVEN');
});

test('a check that errors or times out proves nothing', async () => {
  const abort = Object.assign(new Error('aborted'), { name: 'AbortError' });
  const fetch = fakeFetch({ [HEALTH]: abort, 'https://b.example.com/': new Error('ECONNREFUSED') });
  const out = await verifyReceipts([`http:${HEALTH}`, 'http:https://b.example.com/'], { fetch });
  assert.equal(out.verdict, 'UNPROVEN');
  assert.match(out.lines[0], /timed out; a check that errors proves nothing/);
  assert.match(out.lines[1], /could not be completed; a check that errors proves nothing/);
});

test('configuration receipts do not count alone', async () => {
  const fetch = fakeFetch({ [PR_API]: { json: { merged: true, base: { ref: 'main' } } } });
  const out = await verifyReceipts(['pr:https://github.com/o/r/pull/7 | proves=config'], { fetch });
  assert.equal(out.verdict, 'UNPROVEN');
  assert.match(out.reason, /only configuration receipts passed/);
});

test('pull request: open is a FAIL, wrong base is a FAIL, Bitbucket merged passes', async () => {
  const BB = 'https://api.bitbucket.org/2.0/repositories/w/r/pullrequests/3';
  const fetch = fakeFetch({
    [PR_API]: { json: { merged: false, state: 'open', base: { ref: 'main' } } },
    'https://api.github.com/repos/o/r/pulls/8': { json: { merged: true, base: { ref: 'develop' } } },
    [BB]: { json: { state: 'MERGED', destination: { branch: { name: 'main' } } } },
  });
  const out = await verifyReceipts([
    'pr:https://github.com/o/r/pull/7',
    'pr:github.com/o/r/pull/8 | base=main',
    'pr:https://bitbucket.org/w/r/pull-requests/3 | base=main',
    'pr:https://gitlab.com/o/r/-/merge_requests/1',
  ], { fetch });
  assert.deepEqual(out.results.map((r) => r.state), ['FAIL', 'FAIL', 'PASS', 'FAIL']);
  assert.match(out.lines[0], /pull request is open, not merged/);
  assert.match(out.lines[1], /merged into develop, expected main/);
});

test('commit: on the branch passes, ahead of it fails, repo is required', async () => {
  const fetch = fakeFetch({
    'https://api.github.com/repos/o/r/compare/main...abc1234': { json: { status: 'behind' } },
    'https://api.github.com/repos/o/r/compare/main...def5678': { json: { status: 'ahead' } },
  });
  const out = await verifyReceipts([
    'commit:abc1234 | repo=github.com/o/r | branch=main',
    'commit:def5678 | repo=github.com/o/r | branch=main',
    'commit:abc1234',
  ], { fetch });
  assert.deepEqual(out.results.map((r) => r.state), ['PASS', 'FAIL', 'FAIL']);
});

test('page: version checks, and a clear FAIL when Confluence is not connected', async () => {
  const confluencePage = async (id) => (id === '4242' ? { status: 200, version: 7 } : { status: 404 });
  const deps = { fetch: fakeFetch({}), confluencePage };
  const out = await verifyReceipts(['page:4242 | minversion=7', 'page:4242 | version=6', 'page:1'], deps);
  assert.deepEqual(out.results.map((r) => r.state), ['PASS', 'FAIL', 'FAIL']);
  const bare = await verifyReceipts(['page:4242'], { fetch: fakeFetch({}) });
  assert.match(bare.lines[0], /Confluence is not connected/);
});

test('private and non-http targets are refused without a request', async () => {
  const fetch = fakeFetch({});
  const out = await verifyReceipts([
    'http:http://localhost:8080/health',
    'http:http://10.0.0.5/health',
    'http:https://db.internal/health',
    'http:file:///etc/passwd',
  ], { fetch });
  assert.ok(out.results.every((r) => r.state === 'FAIL'));
  assert.equal(fetch.calls.length, 0);
});

test('local-only kinds are reported and not counted', async () => {
  const out = await verifyReceipts(['cmd:kubectl get pods'], { fetch: fakeFetch({}) });
  assert.equal(out.verdict, 'UNPROVEN');
  assert.match(out.lines[0], /^SKIP/);
});

test('minInstruments counts distinct instruments, not receipts', async () => {
  const fetch = fakeFetch({
    [HEALTH]: { status: 200 },
    'https://svc.example.com/version': { status: 200 },
    [PR_API]: { json: { merged: true, base: { ref: 'main' } } },
  });
  const same = await verifyReceipts([`http:${HEALTH}`, 'http:https://svc.example.com/version'], { fetch }, { minInstruments: 2 });
  assert.equal(same.verdict, 'UNPROVEN');
  assert.match(same.reason, /1 instrument, 2 are required/);
  const two = await verifyReceipts([`http:${HEALTH}`, 'pr:https://github.com/o/r/pull/7'], { fetch }, { minInstruments: 2 });
  assert.equal(two.verdict, 'PROVEN');
});

test('more receipts than the limit is UNPROVEN, not silently truncated', async () => {
  const fetch = fakeFetch({ [HEALTH]: { status: 200 } });
  const out = await verifyReceipts(Array(4).fill(`http:${HEALTH}`), { fetch }, { maxReceipts: 3 });
  assert.equal(out.verdict, 'UNPROVEN');
  assert.match(out.reason, /4 receipts found, the limit is 3/);
});

test('output lines are redacted', async () => {
  const url = 'https://user:hunter2@svc.example.com/health?token=abc123';
  const out = await verifyReceipts([`http:${url}`], { fetch: fakeFetch({ [url]: { status: 200 } }) });
  assert.ok(!out.lines[0].includes('hunter2'));
  assert.ok(!out.lines[0].includes('abc123'));
  assert.equal(redact('Authorization: Bearer abcdefgh12345678'), 'Authorization: Bearer ***');
});

test('suggestReceipts drafts pr: and http: lines and skips private hosts and duplicates', () => {
  const text = 'Fixed in https://github.com/o/r/pull/7/files and https://github.com/o/r/pull/7. Live at https://svc.example.com/health, see http://localhost:3000.';
  assert.deepEqual(suggestReceipts(text), [
    'pr:https://github.com/o/r/pull/7',
    'http:https://svc.example.com/health | status=200',
  ]);
});

test('Rovo lines put the spec and instrument in code spans and stay redacted', async () => {
  const url = 'https://user:hunter2@svc.example.com/health';
  const out = await verifyReceipts([`http:${url}`], { fetch: fakeFetch({ [url]: { status: 200 } }) });
  const line = formatMarkdownLine(out.results[0]);
  assert.match(line, /^PASS \[1\] `HTTP https:\/\/[^`]+` -- .* \(via `GET svc\.example\.com`\)$/);
  assert.ok(!line.includes('hunter2'));
  assert.equal(formatMarkdownLine({ state: 'FAIL', n: 2, spec: 'said:x` [y](z)', detail: 'd' }), "FAIL [2] `said:x' [y](z)` -- d");
});

test('claimLines returns the work item sentences without receipt lines', () => {
  const text = 'The banner shows version 2.1.0.\n\nReceipt: http:https://x.example.com | status=200\nreceipt: `said:ok`\n  Rollout done.  ';
  assert.deepEqual(claimLines(text), ['The banner shows version 2.1.0.', 'Rollout done.']);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { parseReceipt, extractReceipts, adfToText } from '../src/verifier/parse.js';

test('parses kind, target and options', () => {
  const r = parseReceipt('http:https://example.com/version | status=200,204 | contains=2.1.0');
  assert.equal(r.ok, true);
  assert.equal(r.kind, 'http');
  assert.equal(r.target, 'https://example.com/version');
  assert.deepEqual(r.options, { status: '200,204', contains: '2.1.0' });
});

test('a pipe that is not followed by a known option stays in the target', () => {
  const r = parseReceipt('said:ran ps aux | grep nginx | via=worker-2');
  assert.equal(r.target, 'ran ps aux | grep nginx');
  assert.deepEqual(r.options, { via: 'worker-2' });
});

test('rejects unknown kinds, empty targets, repeated options and bad proves=', () => {
  assert.equal(parseReceipt('ftp:host').ok, false);
  assert.equal(parseReceipt('http: | status=200').ok, false);
  assert.equal(parseReceipt('http:https://a.example | status=200 | status=204').ok, false);
  assert.equal(parseReceipt('http:https://a.example | proves=behaviour').ok, false);
  assert.equal(parseReceipt('no kind here').ok, false);
  assert.equal(parseReceipt('').ok, false);
});

test('local-only kinds parse, so they can be reported instead of failing as typos', () => {
  assert.equal(parseReceipt('cmd:kubectl get pods').kind, 'cmd');
});

test('extracts receipt lines with or without bullets and backticks', () => {
  const text = [
    'Deployed 2.1.0 to staging.',
    '- receipt: `http:https://staging.example.com/version | contains=2.1.0`',
    'receipt: pr:https://github.com/o/r/pull/7',
    '  * Receipt: said:it works on my machine',
    'This line mentions a receipt: but not at the start',
  ].join('\n');
  assert.deepEqual(extractReceipts(text), [
    'http:https://staging.example.com/version | contains=2.1.0',
    'pr:https://github.com/o/r/pull/7',
    'said:it works on my machine',
  ]);
});

test('ADF becomes one line per block, with inline code and smart links kept', () => {
  const adf = {
    type: 'doc',
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Shipped.' }] },
      {
        type: 'bulletList',
        content: [
          {
            type: 'listItem',
            content: [{
              type: 'paragraph',
              content: [
                { type: 'text', text: 'receipt: ' },
                { type: 'text', text: 'http:https://a.example.com/health | status=200', marks: [{ type: 'code' }] },
              ],
            }],
          },
        ],
      },
      { type: 'paragraph', content: [{ type: 'text', text: 'receipt: pr:' }, { type: 'inlineCard', attrs: { url: 'https://github.com/o/r/pull/7' } }] },
    ],
  };
  assert.deepEqual(extractReceipts(adfToText(adf)), [
    'http:https://a.example.com/health | status=200',
    'pr:https://github.com/o/r/pull/7',
  ]);
  assert.equal(adfToText(null), '');
});

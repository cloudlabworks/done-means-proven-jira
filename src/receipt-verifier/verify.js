import { parseReceipt, LOCAL_ONLY_KINDS } from './parse.js';
import { CHECKS } from './checks.js';
import { redact } from './redact.js';

export const DEFAULTS = { minInstruments: 1, maxReceipts: 10, deadlineMs: 20000 };

// Verdict rules (the same ones prove-it-done applies to a ledger step):
//   - every receipt is re-run; a self-report (said:) is printed as CLAIM and never counted
//   - one FAIL makes the work item UNPROVEN: a check can only downgrade
//   - PROVEN needs at least one passing receipt that observes behaviour (not proves=config)
//   - passing behaviour receipts must come from at least minInstruments distinct instruments
export async function verifyReceipts(specs, deps, settings = {}) {
  const { minInstruments, maxReceipts, deadlineMs } = { ...DEFAULTS, ...settings };
  const started = Date.now();
  const results = [];

  for (const [i, spec] of specs.slice(0, maxReceipts).entries()) {
    const n = i + 1;
    const receipt = parseReceipt(spec);
    if (!receipt.ok) {
      results.push({ n, state: 'FAIL', spec: receipt.raw, detail: `${receipt.error}; a receipt that cannot be read proves nothing` });
      continue;
    }
    if (receipt.kind === 'said') {
      results.push({ n, state: 'CLAIM', spec, detail: 'a self-report is a claim, not evidence; it does not count', instrument: 'self-report' });
      continue;
    }
    if (LOCAL_ONLY_KINDS.includes(receipt.kind)) {
      results.push({ n, state: 'SKIP', spec, detail: `${receipt.kind}: receipts run on a workstation and cannot be re-run from Jira; it does not count` });
      continue;
    }
    if (Date.now() - started > deadlineMs) {
      results.push({ n, state: 'FAIL', spec, detail: 'not checked, the time budget ran out; a check that did not run proves nothing' });
      continue;
    }
    try {
      const { pass, detail, instrument } = await CHECKS[receipt.kind](receipt, deps);
      results.push({ n, state: pass ? 'PASS' : 'FAIL', spec, detail, instrument, config: receipt.options.proves === 'config' });
    } catch (err) {
      const why = err?.name === 'AbortError' ? 'timed out' : 'could not be completed';
      results.push({ n, state: 'FAIL', spec, detail: `the check ${why}; a check that errors proves nothing`, instrument: receipt.options.via });
    }
  }

  const failed = results.filter((r) => r.state === 'FAIL');
  const behaviour = results.filter((r) => r.state === 'PASS' && !r.config);
  const instruments = new Set(behaviour.map((r) => r.instrument));
  const overLimit = specs.length > maxReceipts;

  let reason = null;
  if (specs.length === 0) reason = 'no receipts found';
  else if (overLimit) reason = `${specs.length} receipts found, the limit is ${maxReceipts}`;
  else if (failed.length) reason = `${failed.length} of ${results.length} receipts failed`;
  else if (behaviour.length === 0) {
    reason = results.some((r) => r.state === 'PASS')
      ? 'only configuration receipts passed; one receipt must observe behaviour'
      : 'only self-reports or receipts that cannot be re-run here';
  } else if (instruments.size < minInstruments) {
    reason = `passing receipts come from ${instruments.size} instrument${instruments.size === 1 ? '' : 's'}, ${minInstruments} are required`;
  }

  return {
    verdict: reason ? 'UNPROVEN' : 'PROVEN',
    reason,
    instruments: [...instruments],
    results,
    lines: results.map(formatLine),
  };
}

export function formatLine(r) {
  const via = r.instrument ? ` (via ${r.instrument})` : '';
  return redact(`${r.state.padEnd(5)} [${r.n}] ${r.spec} -- ${r.detail}${via}`);
}

// Markdown for the Rovo chat. Specs and instrument labels go in code spans so the chat does
// not autolink text such as "http:svc.example.com" into a broken URL. Backticks inside a
// value are replaced, so a work item cannot close the span early.
export function formatMarkdownLine(r) {
  const code = (v) => '`' + redact(String(v)).replace(/`/g, "'") + '`';
  const via = r.instrument ? ` (via ${code(r.instrument)})` : '';
  // Rovo's model "repairs" a double scheme like http:https://x into a broken
  // link, so the Rovo line spells the receipt kind as a word instead.
  const spec = String(r.spec).replace(/^([a-z]+):(?=[a-z]+:\/\/)/i, (_, k) => `${k.toUpperCase()} `);
  return `${r.state} [${r.n}] ${code(spec)} -- ${redact(r.detail)}${via}`;
}

// Text for the transition error dialog. Jira shows it as one block, so keep it short.
export function errorMessage(outcome, limit = 3) {
  const culprits = outcome.results.filter((r) => r.state === 'FAIL').slice(0, limit).map(formatLine);
  const how = outcome.reason === 'no receipts found'
    ? ' Add a line such as "receipt: http:https://service.example.com/health | status=200" to the description or a comment, then try again.'
    : ' Fix or replace the receipt, then try again.';
  return [`Done means proven: ${outcome.reason}.${how}`, ...culprits].join('\n');
}

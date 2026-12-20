// Receipt grammar, shared with prove-it-done (references/receipts.md):
//
//   KIND:TARGET [ | key=value ]...
//
// A separator (" | ") only counts when the next word is a known option key followed by "=",
// so a target that contains a pipe keeps it.

export const KINDS = ['http', 'pr', 'commit', 'page', 'said'];

// Kinds that prove-it-done runs on a workstation. They cannot be re-run from inside Jira,
// so they are reported and never counted.
export const LOCAL_ONLY_KINDS = ['cmd', 'sh', 'file', 'dir'];

export const OPTION_KEYS = [
  'status', 'contains', 'timeout', 'via', 'proves',
  'repo', 'branch', 'base', 'version', 'minversion',
];

const SEPARATOR = new RegExp(` \\| (?=(?:${OPTION_KEYS.join('|')})=)`);
const MAX_SPEC_LENGTH = 2000;

export function parseReceipt(spec) {
  const raw = String(spec ?? '').trim();
  if (!raw) return { ok: false, raw, error: 'empty receipt' };
  if (raw.length > MAX_SPEC_LENGTH) return { ok: false, raw: raw.slice(0, 80), error: 'receipt is too long' };

  const colon = raw.indexOf(':');
  if (colon < 1) return { ok: false, raw, error: 'missing KIND: prefix' };
  const kind = raw.slice(0, colon).toLowerCase();
  if (!KINDS.includes(kind) && !LOCAL_ONLY_KINDS.includes(kind)) {
    return { ok: false, raw, error: `unknown receipt kind "${kind}"` };
  }

  const [target, ...rest] = raw.slice(colon + 1).split(SEPARATOR);
  const options = {};
  for (const part of rest) {
    const eq = part.indexOf('=');
    const key = part.slice(0, eq);
    if (key in options) return { ok: false, raw, error: `option "${key}" given twice` };
    options[key] = part.slice(eq + 1).trim();
  }
  if (!target.trim()) return { ok: false, raw, error: 'missing target' };
  if ('proves' in options && options.proves !== 'config') {
    return { ok: false, raw, error: 'proves= accepts only "config"' };
  }
  return { ok: true, raw, kind, target: target.trim(), options };
}

// A receipt line in a work item: optional bullet, "receipt:", then the spec, optionally in backticks.
const RECEIPT_LINE = /^\s*(?:[-*]\s+)?receipt:\s*`?(.+?)`?\s*$/i;

export function extractReceipts(text) {
  const specs = [];
  for (const line of String(text ?? '').split(/\r?\n/)) {
    const m = RECEIPT_LINE.exec(line);
    if (m) specs.push(m[1].trim());
  }
  return specs;
}

// Atlassian Document Format to plain text, one line per block node.
const BLOCKS = new Set([
  'paragraph', 'heading', 'codeBlock', 'listItem', 'blockquote', 'tableCell', 'tableHeader', 'rule',
]);

export function adfToText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  const out = [];
  walk(node, out);
  return out.join('').replace(/\n{2,}/g, '\n').trim();
}

function walk(node, out) {
  if (!node || typeof node !== 'object') return;
  if (node.type === 'text') out.push(node.text ?? '');
  else if (node.type === 'hardBreak') out.push('\n');
  else if (node.type === 'inlineCard' || node.type === 'blockCard') out.push(node.attrs?.url ?? '');
  for (const child of node.content ?? []) walk(child, out);
  if (BLOCKS.has(node.type)) out.push('\n');
}

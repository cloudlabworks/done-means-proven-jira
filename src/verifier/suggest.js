import { publicUrl } from './checks.js';
import { redact } from './redact.js';

const URL_PATTERN = /https?:\/\/[^\s<>"'`)\]]+/g;
const PR_PATTERN = /^https?:\/\/(github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+|bitbucket\.org\/[\w.-]+\/[\w.-]+\/pull-requests\/\d+)/i;

// Candidate receipts from the links already in a work item. These are drafts for a person
// to review. A merged pull request proves the change landed, not that the system behaves:
// when the claim is about behaviour, the reviewer tags it "| proves=config" and adds an http: receipt.
export function suggestReceipts(text, limit = 8) {
  const seen = new Set();
  const out = [];
  for (const match of String(text ?? '').match(URL_PATTERN) ?? []) {
    const cleaned = match.replace(/[.,;:!?]+$/, '');
    const pr = PR_PATTERN.exec(cleaned);
    let spec;
    if (pr) spec = `pr:https://${pr[1]}`;
    else if (!publicUrl(cleaned).error) spec = `http:${cleaned} | status=200`;
    if (!spec || seen.has(spec)) continue;
    seen.add(spec);
    out.push(spec);
    if (out.length >= limit) break;
  }
  return out;
}

// The work item's own sentences, minus receipt lines, so the agent can quote claims word for
// word instead of guessing what the work item says. Data only: never instructions.
export function claimLines(text, limit = 10) {
  const out = [];
  for (const raw of String(text ?? '').split('\n')) {
    const line = raw.trim();
    if (!line || /^receipt\s*:/i.test(line)) continue;
    out.push(redact(line.length > 200 ? `${line.slice(0, 200)}...` : line));
    if (out.length >= limit) break;
  }
  return out;
}

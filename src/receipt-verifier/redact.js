// Every line shown to a user goes through here. A redactor is a safety net, not a guarantee:
// keep secrets out of receipts.

const PATTERNS = [
  [/(\/\/)[^/\s:@]+:[^/\s@]+@/g, '$1***:***@'],
  [/([?&](?:token|access_token|api[_-]?key|apikey|key|secret|password|sig|signature)=)[^&\s|]+/gi, '$1***'],
  [/\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|ATATT[A-Za-z0-9_\-=]{20,}|xox[abprs]-[A-Za-z0-9-]{10,})\b/g, '***'],
  [/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{8,}/gi, '$1 ***'],
];

export function redact(text) {
  let out = String(text ?? '');
  for (const [pattern, replacement] of PATTERNS) out = out.replace(pattern, replacement);
  return out;
}

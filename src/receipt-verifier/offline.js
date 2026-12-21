// The requirement and observations come from trusted inputs, not the agent.
// All IDs must already be canonical; fuzzy matching is deliberately unsupported.
const fields = ['artifact', 'revision', 'property'];
const isId = (value) => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:/@+-]{0,159}$/.test(value);
const record = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const shape = (value, keys) => record(value) && Object.keys(value).length === keys.length &&
  keys.every((key) => Object.hasOwn(value, key));
const identity = (value) => fields.every((key) => isId(value[key]));
const unproven = (reason) => ({ verdict: 'UNPROVEN', reason });

export function verifyOffline(requirement, observations) {
  if (!shape(requirement, fields) || !identity(requirement)) return unproven('invalid requirement');
  if (!Array.isArray(observations) || observations.length > 100) return unproven('invalid observations');
  if (observations.length === 0) return unproven('no observations');
  for (const row of observations) {
    if (!shape(row, [...fields, 'passed']) || !identity(row) || typeof row.passed !== 'boolean') {
      return unproven('invalid observation');
    }
  }
  const matching = observations.filter((row) => fields.every((key) => row[key] === requirement[key]));
  if (!matching.length) return unproven('no observation matches the exact requirement');
  if (matching.some((row) => !row.passed)) return unproven('a matching observation failed');
  return { verdict: 'PROVEN', reason: 'all matching observations passed' };
}

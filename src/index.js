import api, { route, fetch } from '@forge/api';
import { extractReceipts, verifyReceipts } from './receipt-verifier/index.js';
import { adfToText } from './receipt-verifier/parse.js';
import { errorMessage, formatMarkdownLine } from './receipt-verifier/verify.js';
import { suggestReceipts, claimLines } from './verifier/suggest.js';

const PROPERTY_KEY = 'done-means-proven';
const deps = { fetch };

async function jiraJson(path) {
  const response = await api.asApp().requestJira(path, { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`Jira returned HTTP ${response.status}`);
  return response.json();
}

// Description plus the 50 newest comments, as plain text. Fields changed on the transition
// screen are not saved yet, so they are passed in and read first.
async function workItemText(issueKey, modifiedFields = {}) {
  const parts = [];
  if (modifiedFields.description) parts.push(adfToText(modifiedFields.description));
  if (modifiedFields.comment) parts.push(adfToText(modifiedFields.comment.body ?? modifiedFields.comment));

  if (!modifiedFields.description) {
    const issue = await jiraJson(route`/rest/api/3/issue/${issueKey}?fields=description`);
    parts.push(adfToText(issue.fields?.description));
  }
  const comments = await jiraJson(route`/rest/api/3/issue/${issueKey}/comment?orderBy=-created&maxResults=50`);
  for (const comment of comments.comments ?? []) parts.push(adfToText(comment.body));
  return parts.join('\n');
}

function settingsFrom(configuration) {
  const min = Number(configuration?.minInstruments);
  return Number.isInteger(min) && min >= 1 && min <= 5 ? { minInstruments: min } : {};
}

async function recordVerdict(issueKey, outcome) {
  const body = {
    verdict: outcome.verdict,
    reason: outcome.reason,
    checkedAt: new Date().toISOString(),
    instruments: outcome.instruments,
    lines: outcome.lines,
  };
  await api.asApp().requestJira(route`/rest/api/3/issue/${issueKey}/properties/${PROPERTY_KEY}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

// jira:workflowValidator. Fails closed: if the receipts cannot be read or checked, the
// transition is refused, because a check that errors proves nothing.
export async function validate(args) {
  const issueKey = args?.issue?.key;
  try {
    const text = await workItemText(issueKey, args?.transition?.modifiedFields);
    const outcome = await verifyReceipts(extractReceipts(text), deps, settingsFrom(args?.configuration));
    await recordVerdict(issueKey, outcome).catch(() => {});
    if (outcome.verdict === 'PROVEN') return { result: true };
    return { result: false, errorMessage: errorMessage(outcome) };
  } catch (err) {
    console.error('validate failed', err?.message);
    return {
      result: false,
      errorMessage: 'Done means proven: the receipts could not be checked, and a check that errors proves nothing. Try again in a minute.',
    };
  }
}

function issueKeyFrom(payload) {
  return payload?.issueKey ?? payload?.context?.jira?.issueKey;
}

// Rovo action: re-run the receipts on a work item and return one line per receipt.
export async function checkReceipts(payload) {
  const issueKey = issueKeyFrom(payload);
  if (!issueKey) return { error: 'No work item key was given.' };
  const outcome = await verifyReceipts(extractReceipts(await workItemText(issueKey)), deps);
  return { issueKey, verdict: outcome.verdict, reason: outcome.reason, lines: outcome.results.map(formatMarkdownLine) };
}

// Rovo action: draft receipts from the links already in a work item. Drafts are not evidence.
export async function draftReceipts(payload) {
  const issueKey = issueKeyFrom(payload);
  if (!issueKey) return { error: 'No work item key was given.' };
  const text = await workItemText(issueKey);
  const drafts = suggestReceipts(text);
  return {
    issueKey,
    drafts: drafts.map((spec) => `receipt: \`${spec}\``),
    workItemLines: claimLines(text),
    note: 'Drafts only. Nothing was checked and nothing was added to the work item.',
  };
}

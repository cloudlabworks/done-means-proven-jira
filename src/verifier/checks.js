// One check per receipt kind. Each returns { pass, detail, instrument }.
// A check that errors proves nothing: every thrown error, timeout or unexpected response is a FAIL.

const BODY_LIMIT = 2 * 1024 * 1024;
const DEFAULT_TIMEOUT_S = 8;
const MAX_TIMEOUT_S = 15;

export function timeoutMs(options) {
  const s = Number(options.timeout);
  if (!Number.isFinite(s) || s <= 0) return DEFAULT_TIMEOUT_S * 1000;
  return Math.min(s, MAX_TIMEOUT_S) * 1000;
}

// The verifier runs outside the customer's network, but a receipt is user input and the
// request is ours: refuse anything that is not a public http(s) host name.
export function publicUrl(target) {
  let url;
  try {
    url = new URL(target);
  } catch {
    return { error: 'not a valid URL' };
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return { error: 'only http and https URLs are checked' };
  const host = url.hostname.toLowerCase();
  const literalIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith('[');
  if (literalIp || host === 'localhost' || !host.includes('.') || /\.(local|internal|lan|home|corp)$/.test(host)) {
    return { error: 'only public host names are checked' };
  }
  return { url };
}

async function timedFetch(fetchFn, url, init, ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetchFn(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function readLimited(response) {
  const text = await response.text();
  return text.length > BODY_LIMIT ? text.slice(0, BODY_LIMIT) : text;
}

export async function checkHttp(receipt, deps) {
  const { url, error } = publicUrl(receipt.target);
  const instrument = receipt.options.via ?? (url ? `http:${url.hostname}` : 'http');
  if (error) return { pass: false, detail: error, instrument };

  const wanted = receipt.options.status
    ? receipt.options.status.split(',').map((s) => Number(s.trim()))
    : null;
  if (wanted && wanted.some((n) => !Number.isInteger(n))) {
    return { pass: false, detail: 'status= must be a list of numbers', instrument };
  }

  const response = await timedFetch(deps.fetch, url.toString(), { method: 'GET', redirect: 'follow' }, timeoutMs(receipt.options));
  const statusOk = wanted ? wanted.includes(response.status) : response.status >= 200 && response.status < 300;
  if (!statusOk) {
    const expected = wanted ? wanted.join(' or ') : '2xx';
    return { pass: false, detail: `HTTP ${response.status}, expected ${expected}`, instrument };
  }
  if (receipt.options.contains) {
    const body = await readLimited(response);
    if (!body.includes(receipt.options.contains)) {
      return { pass: false, detail: `HTTP ${response.status} but the body does not contain the expected text`, instrument };
    }
    return { pass: true, detail: `HTTP ${response.status}, body contains the expected text`, instrument };
  }
  return { pass: true, detail: `HTTP ${response.status}`, instrument };
}

const GITHUB_PR = /^(?:https?:\/\/)?github\.com\/([\w.-]+)\/([\w.-]+)\/pull\/(\d+)\/?$/i;
const BITBUCKET_PR = /^(?:https?:\/\/)?bitbucket\.org\/([\w.-]+)\/([\w.-]+)\/pull-requests\/(\d+)\/?$/i;
const GITHUB_REPO = /^(?:https?:\/\/)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/i;

const GITHUB_HEADERS = { accept: 'application/vnd.github+json', 'user-agent': 'done-means-proven-jira' };

async function getJson(deps, url, headers, ms) {
  const response = await timedFetch(deps.fetch, url, { method: 'GET', headers }, ms);
  if (response.status !== 200) return { status: response.status };
  return { status: 200, body: await response.json() };
}

export async function checkPr(receipt, deps) {
  const ms = timeoutMs(receipt.options);
  const gh = GITHUB_PR.exec(receipt.target);
  const bb = gh ? null : BITBUCKET_PR.exec(receipt.target);
  if (!gh && !bb) {
    return { pass: false, detail: 'target must be a GitHub or Bitbucket pull request URL', instrument: receipt.options.via ?? 'pr' };
  }

  if (gh) {
    const instrument = receipt.options.via ?? 'github';
    const [, owner, repo, number] = gh;
    const { status, body } = await getJson(deps, `https://api.github.com/repos/${owner}/${repo}/pulls/${number}`, GITHUB_HEADERS, ms);
    if (status !== 200) return { pass: false, detail: `GitHub returned HTTP ${status} for the pull request`, instrument };
    if (body.merged !== true) return { pass: false, detail: `pull request is ${body.state ?? 'not merged'}, not merged`, instrument };
    if (receipt.options.base && body.base?.ref !== receipt.options.base) {
      return { pass: false, detail: `merged into ${body.base?.ref}, expected ${receipt.options.base}`, instrument };
    }
    return { pass: true, detail: `merged into ${body.base?.ref}`, instrument };
  }

  const instrument = receipt.options.via ?? 'bitbucket';
  const [, workspace, repo, number] = bb;
  const { status, body } = await getJson(deps, `https://api.bitbucket.org/2.0/repositories/${workspace}/${repo}/pullrequests/${number}`, {}, ms);
  if (status !== 200) return { pass: false, detail: `Bitbucket returned HTTP ${status} for the pull request`, instrument };
  if (body.state !== 'MERGED') return { pass: false, detail: `pull request is ${String(body.state).toLowerCase()}, not merged`, instrument };
  const base = body.destination?.branch?.name;
  if (receipt.options.base && base !== receipt.options.base) {
    return { pass: false, detail: `merged into ${base}, expected ${receipt.options.base}`, instrument };
  }
  return { pass: true, detail: `merged into ${base}`, instrument };
}

export async function checkCommit(receipt, deps) {
  const instrument = receipt.options.via ?? 'github';
  if (!/^[0-9a-f]{7,64}$/i.test(receipt.target)) return { pass: false, detail: 'target must be a commit hash, 7 to 64 hex characters', instrument };
  const repo = GITHUB_REPO.exec(receipt.options.repo ?? '');
  if (!repo) return { pass: false, detail: 'repo= must be a GitHub repository, for example repo=github.com/owner/name', instrument };
  const [, owner, name] = repo;
  const ms = timeoutMs(receipt.options);
  const api = `https://api.github.com/repos/${owner}/${name}`;

  if (receipt.options.branch) {
    const branch = encodeURIComponent(receipt.options.branch);
    const { status, body } = await getJson(deps, `${api}/compare/${branch}...${receipt.target}`, GITHUB_HEADERS, ms);
    if (status !== 200) return { pass: false, detail: `GitHub returned HTTP ${status} comparing the commit with ${receipt.options.branch}`, instrument };
    // "behind" or "identical": the branch already contains the commit.
    if (body.status !== 'behind' && body.status !== 'identical') {
      return { pass: false, detail: `commit is not on ${receipt.options.branch}`, instrument };
    }
    return { pass: true, detail: `commit is on ${receipt.options.branch}`, instrument };
  }

  const { status } = await getJson(deps, `${api}/commits/${receipt.target}`, GITHUB_HEADERS, ms);
  if (status !== 200) return { pass: false, detail: `GitHub returned HTTP ${status} for the commit`, instrument };
  return { pass: true, detail: 'commit exists', instrument };
}

// deps.confluencePage(id) resolves to { status, version, title }. It is wired to the
// Confluence REST API in the Forge handler and is absent when the app is installed on Jira only.
export async function checkPage(receipt, deps) {
  const instrument = receipt.options.via ?? 'confluence';
  if (!/^\d+$/.test(receipt.target)) return { pass: false, detail: 'target must be a Confluence page ID', instrument };
  if (!deps.confluencePage) return { pass: false, detail: 'Confluence is not connected to this app, so the page cannot be checked', instrument };

  const exact = receipt.options.version;
  const minimum = receipt.options.minversion;
  for (const value of [exact, minimum]) {
    if (value !== undefined && !/^\d+$/.test(value)) return { pass: false, detail: 'version= and minversion= must be numbers', instrument };
  }

  const page = await deps.confluencePage(receipt.target);
  if (page.status !== 200) return { pass: false, detail: `Confluence returned HTTP ${page.status} for the page`, instrument };
  if (exact !== undefined && page.version !== Number(exact)) {
    return { pass: false, detail: `page is at version ${page.version}, expected ${exact}`, instrument };
  }
  if (minimum !== undefined && page.version < Number(minimum)) {
    return { pass: false, detail: `page is at version ${page.version}, expected at least ${minimum}`, instrument };
  }
  return { pass: true, detail: `page exists at version ${page.version}`, instrument };
}

export const CHECKS = { http: checkHttp, pr: checkPr, commit: checkCommit, page: checkPage };

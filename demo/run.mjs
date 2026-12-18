import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BOT, FIXTURE_AFTER, FIXTURE_BEFORE, FIXTURE_PATH, REPORT_TITLE, approved, patch, planFor, protectedForDemo,
} from './gates.mjs';

const repo = 'anandpragmatic19/goal-pipeline-sandbox';
const owner = 'anandpragmatic19';
const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
if (process.env.GITHUB_REPOSITORY !== repo || event.repository?.full_name !== repo) {
  throw new Error('This workflow is limited to the public dummy repo.');
}
const number = event.issue?.number;
if (!Number.isSafeInteger(number) || number <= 0 || event.issue.pull_request ||
    event.sender?.login !== owner || event.sender.type !== 'User') process.exit(0);

async function api(path, method = 'GET', body, missing = false) {
  const res = await fetch(`https://api.github.com/repos/${repo}/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.GH_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (missing && res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub ${method} ${path} returned ${res.status}`);
  return res.json();
}

async function comments() {
  const items = [];
  for (let page = 1; ; page++) {
    const batch = await api(`issues/${number}/comments?per_page=100&page=${page}`);
    items.push(...batch);
    if (batch.length < 100) return items;
  }
}

function runProof(before, after) {
  const folder = mkdtempSync(join(tmpdir(), 'goal-dummy-'));
  const candidate = join(folder, 'name.mjs');
  const proof = fileURLToPath(new URL('../test/trim-proof.mjs', import.meta.url));
  const check = source => {
    writeFileSync(candidate, source);
    return spawnSync(process.execPath, [proof, candidate], { encoding: 'utf8', env: {} });
  };
  try {
    const red = check(before);
    if (red.status !== 1 || !red.stderr.includes('extra spaces must be removed')) {
      throw new Error('The original fixture must fail the trim assertion.');
    }
    const green = check(after);
    if (green.status !== 0) throw new Error('The patched fixture failed the trim test.');
    console.log('Base: trim assertion failed as expected. Patch: all trim assertions passed.');
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const loadIssue = () => api(`issues/${number}`);
const issue = await loadIssue();
if (issue.state !== 'open' || issue.title !== REPORT_TITLE || issue.user?.login !== owner) process.exit(0);

const plan = planFor(issue);
const thread = await comments();
if (process.env.GITHUB_EVENT_NAME === 'issues') {
  const latest = thread.filter(item => item.user?.login === BOT &&
    item.body.startsWith('<!-- goal-demo-plan ')).at(-1);
  if (latest?.body !== plan.comment) {
    await api(`issues/${number}/comments`, 'POST', { body: plan.comment });
  }
  process.exit(0);
}

const id = event.comment?.id;
if (!Number.isSafeInteger(id)) process.exit(0);
const approval = await api(`issues/comments/${id}`);
if (!approved(issue, thread, approval, owner)) process.exit(0);

const branch = `goal/demo-${number}`;
const prs = await api(`pulls?state=all&head=${owner}:${branch}&base=main`);
if (prs.length) process.exit(0);
if (!protectedForDemo(await api('rules/branches/main'))) {
  throw new Error('Enable the sandbox approval and CI rules before starting the dummy fix.');
}
const base = (await api('git/ref/heads/main')).object.sha;
const file = await api(`contents/${FIXTURE_PATH}?ref=${base}`);
const before = Buffer.from(file.content, 'base64').toString('utf8');
const after = patch(before);
runProof(before, after);

if (!approved(await loadIssue(), await comments(), await api(`issues/comments/${id}`), owner)) {
  throw new Error('The issue or approval changed before publish.');
}
const existing = await api(`git/ref/heads/${branch}`, 'GET', undefined, true);
if (!existing) await api('git/refs', 'POST', { ref: `refs/heads/${branch}`, sha: base });
const head = existing?.object.sha || base;
const candidate = await api(`contents/${FIXTURE_PATH}?ref=${head}`);
const content = Buffer.from(candidate.content, 'base64').toString('utf8');
if (head === base && content === FIXTURE_BEFORE) {
  await api(`contents/${FIXTURE_PATH}`, 'PUT', {
    message: 'Fix dummy name trimming', content: Buffer.from(after).toString('base64'),
    sha: candidate.sha, branch,
  });
} else {
  const comparison = await api(`compare/${base}...${head}`);
  if (content !== FIXTURE_AFTER || comparison.ahead_by !== 1 || comparison.behind_by !== 0 ||
      comparison.files.length !== 1 || comparison.files[0].filename !== FIXTURE_PATH ||
      comparison.files[0].status !== 'modified') {
    throw new Error('The existing demo branch does not match the approved fixture change.');
  }
}

await api('pulls', 'POST', {
  title: 'Demo fix: trim a name', base: 'main', head: branch, draft: true,
  body: `Refs #${number}\n\nPlan: \`${plan.version}\`. [Human approval](${approval.html_url}).\n\nThe trim test failed on \`${base}\` and passed with the fixture patch. Approve the workflow run if GitHub asks. After both checks pass, a human can mark this ready, approve, and merge.`,
});

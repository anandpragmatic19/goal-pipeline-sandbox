import assert from 'node:assert/strict';
import { BOT, FIXTURE_AFTER, FIXTURE_BEFORE, planFor } from '../demo/gates.mjs';

const mode = process.argv[2];
const human = { login: 'anandpragmatic19', type: 'User' };
const issue = { number: 1, title: 'Demo: trim a name', body: 'Dummy report', state: 'open', user: human };
const plan = planFor(issue);
const approval = {
  id: 3, body: `/approve-plan ${plan.version}`, user: human,
  created_at: '2026-12-19T00:01:00Z',
  updated_at: mode === 'edited-approval' ? '2026-12-19T00:02:00Z' : '2026-12-19T00:01:00Z',
  html_url: 'https://example.invalid/approval',
};
const rules = [
  { type: 'pull_request', parameters: { required_approving_review_count: 1,
    require_code_owner_review: true, dismiss_stale_reviews_on_push: true } },
  { type: 'required_status_checks', parameters: { strict_required_status_checks_policy: true,
    required_status_checks: [{ context: 'demo-check' }, { context: 'demo-review' }] } },
];
const pathPrefix = '/repos/anandpragmatic19/goal-pipeline-sandbox/';
const writes = [];

globalThis.fetch = async (input, options) => {
  const url = new URL(input);
  assert.equal(url.origin, 'https://api.github.com');
  assert.ok(url.pathname.startsWith(pathPrefix));
  const path = url.pathname.slice(pathPrefix.length);
  const method = options.method;
  const payload = options.body && JSON.parse(options.body);
  const reply = data => Response.json(data);
  if (method === 'GET') {
    if (path === 'issues/1') return reply(issue);
    if (path === 'issues/1/comments') return reply([{ id: 2, body: plan.comment, user: { login: BOT, type: 'Bot' } }]);
    if (path === 'issues/comments/3') return reply(approval);
    if (path === 'pulls') return reply(mode === 'already-published' ? [{ number: 2 }] : []);
    if (path === 'rules/branches/main') return reply(mode === 'unprotected' ? [] : rules);
    if (path === 'git/ref/heads/main') return reply({ object: { sha: 'base' } });
    if (path === 'contents/demo/name.mjs') return reply({ content: Buffer.from(FIXTURE_BEFORE).toString('base64'), sha: 'blob' });
    if (path === 'git/ref/heads/goal/demo-1') return new Response(null, { status: 404 });
  }
  assert.equal(mode, 'approved', `Unexpected write for ${mode}`);
  writes.push(path);
  if (path === 'git/refs') assert.equal(payload.ref, 'refs/heads/goal/demo-1');
  if (path === 'contents/demo/name.mjs') assert.equal(Buffer.from(payload.content, 'base64').toString(), FIXTURE_AFTER);
  if (path === 'pulls') {
    assert.equal(payload.draft, true);
    assert.equal(payload.base, 'main');
    assert.deepEqual(writes, ['git/refs', 'contents/demo/name.mjs', 'pulls']);
    console.log('DRAFT CREATED');
  }
  return reply({});
};

await import('../demo/run.mjs');

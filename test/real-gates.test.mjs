import assert from 'node:assert/strict';
import test from 'node:test';
import { approvalFor, candidateFiles, checkedHead, fingerprint, isDummyReport, OWNER, reviewPassed, triggerFor } from '../demo/real-gates.mjs';

const issue = { state: 'open', number: 9, title: 'Agent demo: test', body: 'dummy' };
const human = { login: OWNER, type: 'User' };
const base = 'b'.repeat(40);
const hash = fingerprint(issue, base, 'Plan text');
const plan = { base, issueHash: fingerprint(issue, base), hash, version: `real-${hash.slice(0, 12)}`, body: 'Exact plan comment' };
const posted = { id: 10, body: plan.body, user: human };
const approval = { id: 11, body: `/approve-plan ${plan.version}`, user: human, created_at: 'now', updated_at: 'now' };
const routed = { ...issue, title: 'Agent demo: [route] test', user: human };
const mention = { user: human, body: `@${OWNER} please plan this fix` };

test('routes legacy reports immediately and waits for assignment or mention on routed reports', () => {
  assert.equal(triggerFor({ ...issue, user: human }), 'title');
  assert.equal(triggerFor(routed), undefined);
  assert.equal(triggerFor({ ...routed, assignees: [human] }), 'assignment');
  assert.equal(triggerFor(routed, [mention]), 'mention');
  assert.equal(triggerFor({ ...routed, assignees: [human] }, [mention, mention]), 'assignment');
});

test('only trusted, explicit routing requests can start planning for a dummy report', () => {
  const other = { ...human, login: 'someone-else' };
  const bot = { ...human, type: 'Bot' };
  assert.equal(isDummyReport({ ...routed, pull_request: {} }), false);
  assert.equal(isDummyReport({ ...routed, body: 'a'.repeat(1601) }), false);
  assert.equal(triggerFor({ ...routed, user: other }, [mention]), undefined);
  assert.equal(triggerFor({ ...routed, state: 'closed' }, [mention]), undefined);
  assert.equal(triggerFor({ ...routed, assignees: [other, bot] }), undefined);
  assert.equal(triggerFor(routed, [{ ...mention, user: bot }, { ...mention, user: other }]), undefined);
  for (const body of [`> ${mention.body}`, `    ${mention.body}`, `\x60\x60\x60\n${mention.body}\n\x60\x60\x60`,
    `\x60${mention.body}\x60`, `/approve-plan ${mention.body}`, `@${OWNER}-other plan`, `@${OWNER} review`, `@${OWNER}`]) {
    assert.equal(triggerFor(routed, [{ ...mention, body }]), undefined, body);
  }
  assert.equal(triggerFor(routed, [{ ...mention, body: `@${OWNER} fix this` }]), 'mention');
});

test('the exact current plan needs an unedited approval from the human owner', () => {
  assert.equal(approvalFor(issue, base, plan, [posted, approval]), approval);
  assert.equal(approvalFor({ ...issue, state: 'closed' }, base, plan, [posted, approval]), undefined);
  assert.equal(approvalFor({ ...issue, body: 'changed' }, base, plan, [posted, approval]), undefined);
  assert.equal(approvalFor(issue, 'new base', plan, [posted, approval]), undefined);
  assert.equal(approvalFor(issue, base, plan, [posted, { ...approval, updated_at: 'later' }]), undefined);
  assert.equal(approvalFor(issue, base, plan, [posted, { ...approval, user: { ...human, type: 'Bot' } }]), undefined);
  assert.equal(approvalFor(issue, base, plan, [{ ...posted, body: 'edited' }, approval]), undefined);
});

test('the agent result can produce only the dummy formatter and its regression', () => {
  assert.deepEqual(Object.keys(candidateFiles(9, { source: 'source', test: 'test' })), ['demo/name.mjs', 'test/real-9.test.mjs']);
  assert.throws(() => candidateFiles(9, { source: 'source', test: 'test', '.github/extra': 'bad' }));
  assert.throws(() => candidateFiles(9, { source: '', test: 'test' }));
});

test('the two required checks must pass on the unchanged PR head', () => {
  const head = 'a'.repeat(40);
  const checks = ['demo-check', 'demo-review'].map(name=>({ name, head_sha: head, conclusion: 'success', app: { slug: 'github-actions' } }));
  assert.equal(checkedHead({ head: { sha: head }, draft: true }, head, checks), true);
  assert.equal(checkedHead({ head: { sha: 'new' }, draft: true }, head, checks), false);
  assert.equal(checkedHead({ head: { sha: head }, draft: true }, head, [checks[0], { ...checks[1], conclusion: 'skipped' }]), false);
});

test('accepts an explicit PASS with a separate explanation', () => {
  assert.equal(reviewPassed('PASS'), true);
  assert.equal(reviewPassed('PASS\n\nThe diff matches the plan. I did not run CI.'), true);
  assert.equal(reviewPassed('  PASS  \r\nThe regression is covered.'), true);
});

test('does not pass a blocked, ambiguous, or conflicting review', () => {
  assert.equal(reviewPassed('BLOCKED\nThe regression misses the boundary.'), false);
  assert.equal(reviewPassed('Tests PASS, but the patch has a bug.'), false);
  assert.equal(reviewPassed('PASS\n\nBLOCKED: the result is incorrect.'), false);
  assert.equal(reviewPassed(''), false);
});

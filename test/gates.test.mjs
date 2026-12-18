import assert from 'node:assert/strict';
import test from 'node:test';
import { planFor, approved, patch, FIXTURE_BEFORE, FIXTURE_AFTER } from '../demo/gates.mjs';

const issue = { number: 4, state: 'open', title: 'Demo: trim a name', body: 'Use the dummy trim fixture.',
  user: { login: 'owner', type: 'User' } };
const plan = planFor(issue);
const published = { id: 5, body: plan.comment, user: { login: 'github-actions[bot]', type: 'Bot' } };
const approval = { id: 6, body: `/approve-plan ${plan.version}`, created_at: '2026-12-19T00:01:00Z',
  updated_at: '2026-12-19T00:01:00Z', user: issue.user };

test('an unedited human comment approves only the current plan', () => {
  const accept = (comment, input = issue, plans = [published]) => approved(input, plans, comment, 'owner');
  assert.equal(accept(approval), true);
  assert.equal(accept({ ...approval, body: 'please fix' }), false);
  assert.equal(accept({ ...approval, body: '/approve-plan old' }), false);
  assert.equal(accept({ ...approval, updated_at: '2026-12-19T00:02:00Z' }), false);
  assert.equal(accept({ ...approval, user: { login: 'owner', type: 'Bot' } }), false);
  assert.equal(accept({ ...approval, user: { login: 'guest', type: 'User' } }), false);
  assert.equal(accept(approval, { ...issue, title: 'Edited report' }), false);
  assert.equal(accept(approval, { ...issue, state: 'closed' }), false);
  assert.equal(accept(approval, issue, [{ ...published, body: 'edited plan' }]), false);
  assert.equal(accept({ ...approval, id: 3 }), false);
});

test('the demo patch can change only the exact known fixture', () => {
  assert.equal(patch(FIXTURE_BEFORE), FIXTURE_AFTER);
  assert.throws(() => patch(FIXTURE_AFTER));
  assert.throws(() => patch('unknown content'));
});

test('the publisher requires human review and both current CI checks', async () => {
  const { protectedForDemo } = await import('../demo/gates.mjs');
  const rules = [
    { type: 'pull_request', parameters: { required_approving_review_count: 1,
      require_code_owner_review: true, dismiss_stale_reviews_on_push: true } },
    { type: 'required_status_checks', parameters: { strict_required_status_checks_policy: true,
      required_status_checks: [{ context: 'demo-check' }, { context: 'demo-review' }] } },
  ];
  assert.equal(protectedForDemo([]), false);
  assert.equal(protectedForDemo(rules.slice(0, 1)), false);
  assert.equal(protectedForDemo(rules), true);
  rules[1].parameters.required_status_checks.pop();
  assert.equal(protectedForDemo(rules), false);
});

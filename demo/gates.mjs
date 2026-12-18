import { createHash } from 'node:crypto';

export const FIXTURE_PATH = 'demo/name.mjs';
export const FIXTURE_BEFORE = 'export const displayName = name => name;\n';
export const FIXTURE_AFTER = 'export const displayName = name => name.trim();\n';
export const REPORT_TITLE = 'Demo: trim a name';
export const BOT = 'github-actions[bot]';
const PLAN = 'Trim leading and trailing spaces in `demo/name.mjs`. Preserve spaces within a name. Prove the regression fails before and passes after.';

export function planFor(issue) {
  const hash = createHash('sha256')
    .update(JSON.stringify([issue.number, issue.title, issue.body, PLAN])).digest('hex');
  const version = `demo-${hash.slice(0, 12)}`;
  return {
    hash,
    version,
    comment: `<!-- goal-demo-plan ${hash} -->\n### Plan ${version}\n\n${PLAN}\n\nTo approve this plan, comment \`/approve-plan ${version}\`.`,
  };
}

export function approved(issue, comments, comment, owner) {
  const plan = planFor(issue);
  const latest = comments.filter(item => item.user?.login === BOT && item.user.type === 'Bot'
    && item.body.startsWith('<!-- goal-demo-plan ')).at(-1);
  return issue.state === 'open' && issue.title === REPORT_TITLE &&
    comment?.user?.login === owner && comment.user.type === 'User' &&
    comment.created_at === comment.updated_at && comment.body.trim() === `/approve-plan ${plan.version}` &&
    latest?.body === plan.comment && comment.id > latest.id;
}

export function patch(source) {
  if (source !== FIXTURE_BEFORE) throw new Error('The known dummy fixture has changed.');
  return FIXTURE_AFTER;
}

export function protectedForDemo(rules) {
  const review = rules.find(rule => rule.type === 'pull_request')?.parameters;
  const ci = rules.find(rule => rule.type === 'required_status_checks')?.parameters;
  return review?.required_approving_review_count >= 1 && review.require_code_owner_review === true &&
    review.dismiss_stale_reviews_on_push === true && ci?.strict_required_status_checks_policy === true &&
    ['demo-check', 'demo-review'].every(name => ci.required_status_checks?.some(check => check.context === name));
}

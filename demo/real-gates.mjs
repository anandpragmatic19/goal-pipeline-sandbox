import { createHash } from 'node:crypto';

export const OWNER = 'anandpragmatic19';
export const REPO = `${OWNER}/goal-pipeline-sandbox`;
export const sha256 = text => createHash('sha256').update(text).digest('hex');
export const fingerprint = (issue, base, plan = '') =>
  sha256(JSON.stringify([issue.number, issue.title, issue.body, base, plan]));
const human = user => user?.login === OWNER && user.type === 'User';
const routedTitle = 'Agent demo: [route] ';
const planningMention = new RegExp(`^(?:[ \\t]*\\r?\\n)* {0,3}@${OWNER}[ \\t]+(?:please[ \\t]+)?(?:plan|fix|implement|change)\\b`, 'i');

export function isDummyReport(issue) {
  return issue.state === 'open' && !issue.pull_request && human(issue.user) &&
    issue.title.startsWith('Agent demo: ') && typeof issue.body === 'string' && issue.body.length <= 1600;
}

export function triggerFor(issue, comments = []) {
  if (!isDummyReport(issue)) return;
  if (!issue.title.startsWith(routedTitle)) return 'title';
  if (issue.assignees?.some(human)) return 'assignment';
  if (comments.some(comment => human(comment.user) && planningMention.test(comment.body))) return 'mention';
}

export function approvalFor(issue, base, plan, comments) {
  if (issue.state !== 'open' || fingerprint(issue, base) !== plan.issueHash) return;
  const posted = comments.find(comment => human(comment.user) && comment.body.trimEnd() === plan.body);
  if (!posted) return;
  return comments.find(comment => comment.id > posted.id && human(comment.user) &&
    comment.created_at === comment.updated_at && comment.body.trim() === `/approve-plan ${plan.version}`);
}

export function candidateFiles(issue, result) {
  if (!Number.isSafeInteger(issue) || issue < 1 || Object.keys(result).sort().join() !== 'source,test' ||
      ![result.source, result.test].every(text => typeof text === 'string' && text.trim() && text.length <= 3000)) {
    throw new Error('Expected only two short dummy fixture files.');
  }
  return { 'demo/name.mjs': result.source, [`test/real-${issue}.test.mjs`]: result.test };
}

export function checkedHead(pr, head, checks) {
  return pr.draft && pr.head.sha === head && ['demo-check', 'demo-review'].every(name =>
    checks.find(check => check.name === name && check.app?.slug === 'github-actions' &&
      check.head_sha === head)?.conclusion === 'success');
}

export function reviewPassed(text) {
  const [verdict, ...details] = text.trim().split(/\r?\n/);
  return verdict.trim() === 'PASS' && details.every(line => !/^\s*(?:\*\*)?BLOCKED\b/.test(line));
}

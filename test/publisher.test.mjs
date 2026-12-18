import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const launcher = new URL('./publisher-fixture.mjs', import.meta.url).pathname;

function replay(mode) {
  const folder = mkdtempSync(join(tmpdir(), 'goal-publisher-test-'));
  const event = join(folder, 'event.json');
  writeFileSync(event, JSON.stringify({
    repository: { full_name: 'anandpragmatic19/goal-pipeline-sandbox' },
    sender: { login: 'anandpragmatic19', type: 'User' },
    issue: { number: 1 },
    comment: { id: 3 },
  }));
  try {
    return spawnSync(process.execPath, [launcher, mode], { encoding: 'utf8', env: {
      GITHUB_EVENT_PATH: event,
      GITHUB_EVENT_NAME: 'issue_comment',
      GITHUB_REPOSITORY: 'anandpragmatic19/goal-pipeline-sandbox',
      GH_TOKEN: 'dummy-test-token',
    } });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

test('publishes one draft only after a valid approval and a red-green proof', () => {
  const first = replay('approved');
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout, /trim assertion failed as expected/);
  assert.match(first.stdout, /DRAFT CREATED/);

  for (const mode of ['edited-approval', 'already-published']) {
    const result = replay(mode);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, '');
  }

  const unprotected = replay('unprotected');
  assert.equal(unprotected.status, 1);
  assert.match(unprotected.stderr, /Enable the sandbox approval and CI rules/);
  assert.equal(unprotected.stdout, '');
});

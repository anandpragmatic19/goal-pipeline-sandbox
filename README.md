# Goal pipeline sandbox

A zero-model-cost example of Goal's issue-to-PR flow. The input is one dummy trim bug. The planner, patch and review are scripted fixtures. They make no AI calls. Use dummy content in this public repo.

## Turn on the live demo

1. A human reviews and merges the setup PR. GitHub runs issue workflows from the default branch.
2. The repo owner creates an active ruleset for `main` with no bypass actors. Require a PR, one code owner approval, dismissal of old approvals on push and current passing `demo-check` and `demo-review` checks. The publisher checks for these rules before it creates a fix branch. The repo owner is the code owner.
3. In this sandbox only, enable **Allow GitHub Actions to create and approve pull requests** under **Settings → Actions → General → Workflow permissions**. GitHub groups creation and approval in one switch. The demo token is short-lived. The demo workflow has no action that approves or merges a PR.

## Try it

1. As the repo owner, open an issue titled **Demo: trim a name**. Use a dummy body such as “Entering spaces around Ada should display Ada.”
2. Wait for the bot's plan comment. Copy its exact `/approve-plan` command into a new comment.
3. The bot checks the current plan and the sandbox rules, runs the trim test against the original and patched fixtures, then opens one draft PR. The workflow log records the failing and passing results.
4. Use **Approve workflows to run** if GitHub asks. The review job runs after the check job and records the exact commit it checked. Both jobs start again on a new pushed commit.
5. A human marks the draft ready, reviews it and can merge after the rules pass. Check the PR's GitHub activity for the approval and merge. Only one dummy issue can complete this fixture. A second issue after merge finds the fixture already fixed.

For a local check, run `node --test test/gates.test.mjs`. The intentionally failing baseline proof is `node test/trim-proof.mjs "$PWD/demo/name.mjs"`. The fix PR makes that proof pass. The default-branch workflow keeps credentials in the publisher and passes an empty environment to the fixture test process.

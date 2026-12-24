# Repository workflow instructions

## Branches and pull request targets

- There should always be two long-lived branches: `staging` and `production`.
- The `staging` branch is used to integrate and test changes before they are promoted.
- The `production` branch, the default, holds promoted, validated milestones.
- Promote `staging` to `production` with one pull request per milestone, following the merge gates below. Open it from a branch cut at the validated `staging` commit, such as `chore/promote-m0`, so later task merges do not enter it during the review.
- Never use `staging` itself as the head of a promotion PR. The repository deletes head branches automatically on merge, so `staging` would be deleted.
- Always use `staging` as the base branch for new work.
- Target pull requests at `staging`, except for milestone promotions or when the user specifically requests another target.
- Name branches `{type}/{slugified-title}`.
- Use a lowercase, hyphen-separated title slug that concisely describes the work; omit redundant wording.
- These branch naming rules take precedence over a default `codex/` prefix.

## Commits

Use `type: description` and keep commit messages lowercase unless doing so would lose meaning (for example, case-sensitive identifiers).

Allowed types:
- `feat`: introduces a new feature.
- `fix`: fixes a bug.
- `chore`: changes unrelated to a fix or feature that do not modify source or test files (for example, maintenance updates to dependencies).
- `refactor`: changes code without fixing a bug or adding a feature.
- `docs`: updates documentation, such as README or other Markdown files.
- `style`: changes formatting without changing code meaning, such as whitespace or missing semicolons.
- `test`: adds or corrects tests.
- `perf`: improves performance.
- `ci`: changes continuous integration.
- `build`: changes the build system or external dependencies.
- `revert`: reverts a previous commit.

Examples:
- `fix: reset readiness after roster changes`
- `feat: add bilingual room invitations`

## Pull requests

Use the following PR description structure. Replace placeholders with concrete details and omit cross-repository links when they do not apply. List every changed file with a brief description. Report only tests actually run as completed; leave pending checks unchecked and explain any tests that were not run.
The PR title should follow this format: `{type} {title}` (eg. `Fix reset lobby readiness`).
Below, the format for the PR description.

```markdown
## PR Title (eg. "Fix reset lobby readiness")
### Description
- Detailed explanation of the implementation.
- Files changed:
  - `path/to/file`: brief description of changes.

### Notes
- Things requiring particular attention: things that might need fixing in the future, decision that will impact other parts of the codebase, etc.

### Tests
- [ ] Test one
- [ ] Test two
- [ ] Automated tests
- [ ] Manual tests
    - [ ] Manual test I need to do here

### Related Tickets
- Refs #N
- Related PR: [link](url) (if any)

### Write-up
What changed and why, in detail, for an experienced developer learning the Cidadezinha web stack.
```

## Workflow

When starting work on a new feature or bug fix:
1. Read the ticket and its acceptance criteria.
2. Create a new branch with the naming convention `{type}/{slugified-title}` (eg. `fix/reset-lobby-readiness`).
3. Push the branch to the repository.
4. Outside an orchestrated session, if the active branch in my local environment is staging, pull the changes from staging to my local environment and checkout the created branch.
5. Outside an orchestrated session, if there's another active branch in my local environment, ask me if I want to work in a separate worktree or if I want to checkout staging and checkout the created branch in my local environment.
6. Use your own model to implement the feature or bug fix.
7. Run the relevant validation.
8. Open a pull request with the branch according to the orientations above.
9. Run a code review and add the review findings to a separate comment. Each review comment should have: type, severity, complexity, and description fields. In an orchestrated session, the independent reviewer does this.
10. Record additional fixes and follow-up findings in the same comment thread where supported.
11. Create a blog text to describe the changes and the purpose of the changes. Use markdown and make it as detailed as possible, with code blocks and other formatting. Put it in the PR's `### Write-up` section.
12. Outside an orchestrated session, ask me to review the changes. In an orchestrated session, the merge rules below apply instead.
13. When a milestone's exit check passes on `staging`, open its promotion PR to `production` as described under [Branches](#branches-and-pull-request-targets) and follow the promotion gates below. Do not open one after each task merge.

## Merging

- The orchestrator may merge a task PR into `staging` once an independent agent has approved the exact commit and applicable QA and required checks pass. Require the aggregate `check` job once installed. Only during governance bootstrap before CI exists, record independent documentation checks and explicitly report unavailable CI. A new commit needs a new approval.
- Workers and reviewers never merge.
- During an authorized autonomous session the orchestrator may approve eligible changes, promote validated milestones and coordinate releases. Outside that assignment ask the owner before promotion. Respect branch protection and required GitHub identities in all cases.
- GitHub closes issues by keyword only when a change reaches `production`, the default branch. Write `Refs #N` in PRs. The orchestrator closes the issue after the merge to `staging`.

## Cidadezinha delivery

Read the [specification](docs/technical-spec.md), [README](README.md) and [orchestration rules](.agents/orchestrator.md). Consult the roadmap, status, architecture, conventions, testing, setup and decisions in `docs/` as they land. Reconcile records with GitHub before resuming a CZ issue.

- The orchestrator coordinates exclusively. Delegate every edit, conflict, investigation of defects, test, review and deployment. Give each [worker](.agents/worker.md) an isolated worktree from current staging. Preserve the owner's checkout. Never force-push or delete staging or production.
- Use strict TypeScript, React/Vite, Node/Socket.IO and PostgreSQL. Keep rules deterministic and server-only. Validate commands at runtime, authorize each request and send only recipient-safe views. Never log credentials, chat or private decisions.
- Ship pt-BR and en together, including accessible labels. Keep semantic history independent of language. Verify keyboard, mobile, reduced motion and non-color cues. Use original assets and record creator, source and license.
- Keep one focused task per PR. Include decisions, acceptance results, risks and applicable UI evidence. Obtain [independent review](.agents/reviewer.md) and [QA](.agents/qa.md) on the current head. Recheck the SHA before merge and verify staging after integration before closing the issue.
- For promotion, verify all required issues and milestone QA at the frozen staging SHA. Independently review the promotion diff and apply the same checks and approval gates. Verify production after merge. Delegate updates to `docs/project-status.md` at checkpoints with both SHAs, issues, PRs, evidence, blockers and next tasks.
- Escalate material scope changes, spending, sensitive permissions, irreversible data loss and legal decisions. Deploy only to authorized infrastructure.

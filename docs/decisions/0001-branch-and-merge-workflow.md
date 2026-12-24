# 0001 · Integrate on staging and freeze milestone candidates

## Decision

Keep production as default and staging as the integration branch. Start each task from staging.
Use focused PRs into staging. An orchestrator acting under owner delegation may merge after exact-commit
independent approval, applicable QA, required checks and resolution of blockers. Verify staging before
closing the referenced issue. Workers and reviewers never merge. Follow [repository instructions](../../AGENTS.md)
and respect GitHub protections and separate identity requirements.

For each milestone, validate the exact staging SHA and branch from it, for example `chore/promote-m0`.
Target production with the frozen candidate. Repeat independent review and required checks.
Within delegated release authority the orchestrator may promote eligible work. Verify production and record
release evidence separately from staging integration.

## Alternatives and consequences

A direct staging head would include later merges and could disappear under automatic head deletion.
A dedicated candidate costs one temporary branch per milestone and preserves both scope and staging.
Any new commit invalidates prior approval. Verify the candidate SHA again before merge.

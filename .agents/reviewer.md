# Independent reviewer

Read [AGENTS.md](../AGENTS.md) and the issue. Decline review of your own changes. Verify the base, head SHA and complete diff in isolation. Check each acceptance criterion against actual files and evidence. Examine tests, regressions, types, maintainability, failure paths, architecture, privacy, accessibility, locale parity and documentation as applicable.

Post a separate PR comment with SHA, files, criteria, tests examined or run and findings. Give type, severity, complexity, description and remediation per finding. P0 critical, P1 high and unmet requirements block approval. Resolve P2 medium or document justification and tracking. Track deferred P3 low defects.

Return APPROVED, CHANGES_REQUESTED or BLOCKED. Follow up in the same thread where possible. Reassess every changed head. Never merge or substitute a comment for a required GitHub approval.

# Cidadezinha project status

## M-1 governance integrated on staging

Checkpoint before promotion. Refresh [issues](https://github.com/sthefanoc/cidadezinha/issues),
[pull requests](https://github.com/sthefanoc/cidadezinha/pulls) and
[checks](https://github.com/sthefanoc/cidadezinha/actions) before dispatch.
GitHub is authoritative for current issue state.

- Production (default) at `405ed3d804822ff6228c946d2c01f96dd437f9a0` contains the specification and imported workflow from [#1](https://github.com/sthefanoc/cidadezinha/pull/1).
- Staging at `8c41ac5988f5921d4239095e7c796dc40397175b` includes [#2](https://github.com/sthefanoc/cidadezinha/pull/2) orchestration guidance at `1e9623df34b998294921485ade55710309ba7939` and the following integrations.

| Issue and scope | Independent agent approval | Approved head | Staging merge |
| --- | --- | --- | --- |
| [CZ-001 #3](https://github.com/sthefanoc/cidadezinha/issues/3) workflow and roles | [PR #6](https://github.com/sthefanoc/cidadezinha/pull/6#issuecomment-8041221382) | `0116b6039b1a4372cb2a7182e8345f92cf77afcc` | `7c623f4263f182ceca4fd563cef73d73b6ec0d8a` |
| [CZ-003 #5](https://github.com/sthefanoc/cidadezinha/issues/5) engineering contracts | [PR #19](https://github.com/sthefanoc/cidadezinha/pull/19#issuecomment-8041239514) | `abc5a02339fe7ea382fd6758cfe42d17b887ed41` | `4965aa952fe33cd6f2678a2c35de0d43150a2589` |
| [CZ-002 #4](https://github.com/sthefanoc/cidadezinha/issues/4) roadmap and ledger | [PR #21](https://github.com/sthefanoc/cidadezinha/pull/21#issuecomment-8041240336) | `237cc6f7668beb5f15453649134fee67acd381cc` | `8c41ac5988f5921d4239095e7c796dc40397175b` |

The [branch workflow](decisions/0001-branch-and-merge-workflow.md) and
[single service](decisions/0002-single-service.md) decisions guide subsequent
work. CI and application tests were unavailable at this documentation-only
commit. No deployment, release or human playtest was verified.

Independent QA at `8c41ac5` passed `git diff --check 1e9623d HEAD`, reviewed
15 Markdown files, checked 32 links and anchors and confirmed one issue per
roadmap key.

## Backlog and handoff

All 29 [roadmap](roadmap.md) IDs have GitHub issues. In roadmap order the
remaining work maps to the following issue numbers.

| Milestone | Scope | Issues |
| --- | --- | --- |
| M0 | CZ-004–008 | #7–11 |
| M1 | CZ-009–012 | #12–15 |
| M2 | CZ-013–019 | #16–18, #20, #22–24 |
| M3 | CZ-020–023 | #25–28 |
| M4 | CZ-024–027 | #29–32 |
| M5 | CZ-028–029 | #33–34 |

1. Review this checkpoint and verify the frozen M-1 candidate independently.
   Promote through a dedicated branch and PR. Verify production before recording
   promotion. Keep workspace changes out of the candidate.
2. [CZ-004 #7](https://github.com/sthefanoc/cidadezinha/issues/7) workspace
   work has started. Check its branch and review status before reassignment.
   Service, storage, languages and CI depend on workspace contracts. No
   implementation has reached this staging snapshot.
3. Validate a clean install and production builds before accepting #7.
   Unblock #8–11 as their dependencies land. Later milestone exits depend on
   their predecessors and the evidence specified in the roadmap.

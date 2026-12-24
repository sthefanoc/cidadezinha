# Cidadezinha project status

## M-1 governance bootstrap

Snapshot taken from the base of CZ-002. Refresh against
[issues](https://github.com/sthefanoc/cidadezinha/issues),
[pull requests](https://github.com/sthefanoc/cidadezinha/pulls) and
[checks](https://github.com/sthefanoc/cidadezinha/actions) before assigning
work. GitHub is authoritative for current issue state.

| Branch | Verified commit | Integrated scope |
| --- | --- | --- |
| production (default) | `405ed3d804822ff6228c946d2c01f96dd437f9a0` | [PR #1](https://github.com/sthefanoc/cidadezinha/pull/1) specification and imported workflow |
| staging | `1e9623df34b998294921485ade55710309ba7939` | Also [PR #2](https://github.com/sthefanoc/cidadezinha/pull/2) orchestration instructions |

No implementation, CI workflow, test harness or release was present at this
baseline. No deployment, human playtest or production gameplay is verified.
The two merged documentation PRs need no reimplementation.

## Open work at assignment

| Issue | Scope | Pending evidence |
| --- | --- | --- |
| [CZ-001 #3](https://github.com/sthefanoc/cidadezinha/issues/3) | Replace inherited project instructions and clarify delegated authority | Independent conflict and workflow review |
| [CZ-002 #4](https://github.com/sthefanoc/cidadezinha/issues/4) | [Roadmap](roadmap.md) and this ledger | Check issue coverage, links and baseline against GitHub |
| [CZ-003 #5](https://github.com/sthefanoc/cidadezinha/issues/5) | Architecture, conventions, setup, testing and decisions | Verify contracts and identify future checks explicitly |

All three require exact-head review and integrated documentation QA. No
blocked issue was identified at assignment. Future CI cannot supply evidence
for the baseline. Respect repository protection and any checks added since.

## Next handoff

1. Reconcile linked branches and PRs for #3–#5. Record approvals, exact heads,
   merge SHAs, checks and remaining findings at integration.
2. Verify the GitHub backlog against CZ-004 through CZ-029 and close only
   verified integrations. Freeze M-1 after all gates pass. Use a temporary
   promotion branch to preserve staging and verify the production result.
3. Start CZ-004 from reviewed staging, then parallelize service, storage,
   languages and checks with distinct file ownership. No M0 exit evidence
   exists at this checkpoint.

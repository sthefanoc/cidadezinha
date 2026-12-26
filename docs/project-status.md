# Cidadezinha project status

## M4 friends beta checkpoint

This snapshot supersedes the handoffs below. Refresh [GitHub issues](https://github.com/sthefanoc/cidadezinha/issues)
and [open pull requests](https://github.com/sthefanoc/cidadezinha/pulls) before resuming.

- Production `254eff8c9cd71da7aedbf20f6f26dd859f60c5d5` contains M3 via
  [#60](https://github.com/sthefanoc/cidadezinha/pull/60#issuecomment-8082118543).
  Its tree matches frozen staging `2ec29dfbf4f41a7c55b3fa719bb39f1122f96acd`.
  [Promotion checks](https://github.com/sthefanoc/cidadezinha/actions/runs/51881933368)
  passed. See the [production run](https://github.com/sthefanoc/cidadezinha/actions/runs/51882269103).
- Staging `4553cef133d03b3dec11a0001429f2de260f5c16` adds M4 artwork,
  phone controls, bilingual rules and the balance report. No public game
  URL, human playtest or release tag has been verified.

| Scope | Independent approval | Reviewed head | Staging merge and checks |
| --- | --- | --- | --- |
| Recovery service | [#53](https://github.com/sthefanoc/cidadezinha/pull/53#issuecomment-8066774286) | `9e90691ca5aea7e0f2c6bc7108cc6c740eb7d840` | [c4f8ba0](https://github.com/sthefanoc/cidadezinha/actions/runs/51788176876) |
| Recovery client | [#54](https://github.com/sthefanoc/cidadezinha/pull/54#issuecomment-8066950998) | `b2e47b6cb2aeb01662ce9fb12bd56318d4e918bd` | [2ec29df](https://github.com/sthefanoc/cidadezinha/actions/runs/51789354832) |
| [65 SVGs, #29](https://github.com/sthefanoc/cidadezinha/issues/29) | [#55](https://github.com/sthefanoc/cidadezinha/pull/55#issuecomment-8066873591) | `e07060f756ed6a74e9496e12440e6ea969d97ad9` | [0a1727d](https://github.com/sthefanoc/cidadezinha/actions/runs/51881951841) |
| Balance simulation | [#59](https://github.com/sthefanoc/cidadezinha/pull/59#issuecomment-8082109719) | `83b8118a8ce0a0eebe5a0457837626f39b44092d` | [a4849ad](https://github.com/sthefanoc/cidadezinha/actions/runs/51881981727) |
| [Layouts, #30](https://github.com/sthefanoc/cidadezinha/issues/30) and [languages, #31](https://github.com/sthefanoc/cidadezinha/issues/31) | [#57](https://github.com/sthefanoc/cidadezinha/pull/57#issuecomment-8082172368) | `ae776dc8bdd5f93ea5b70cba3260f5dafb66e1a1` | [4553cef](https://github.com/sthefanoc/cidadezinha/actions/runs/51882491606) |

Recovery issues #25–28 are complete. Tests covered duplicate commands,
private views, restart, fresh pause consent, seat recovery and expiry.
The illustrated client passed 23 unit tests and eight Chromium tests,
including phone chat selection and desktop language switching. Independent
review reproduced all 600 seeded matches without a stalled transition.
Simulations cannot establish negotiation behavior or actual session time.

### Next gates

1. For [operations #33](https://github.com/sthefanoc/cidadezinha/issues/33),
   verify integration of [#58](https://github.com/sthefanoc/cidadezinha/pull/58)
   at reviewed head `5083a1cc625209616aeb2444bc48621777ea773e` and its
   [container checks](https://github.com/sthefanoc/cidadezinha/actions/runs/51882354724).
   The local PostgreSQL 17 rollback rehearsal from `2ec29df` to `c4f8ba0`
   preserved a paused v1 snapshot using reduced images and read-only host
   libraries. Repeat with the actual candidate and compatible rollback
   images before deployment.
2. For [human playtest #32](https://github.com/sthefanoc/cidadezinha/issues/32),
   freeze a verified staging candidate. Obtain hosting authorization and a
   spending limit before provisioning a persistent HTTPS service and private
   database. Invite 3–8 volunteers, check whether they can finish unaided
   within 30–60 minutes and record aggregate findings using the
   [playtest sheet](balance.md). Keep room links and private choices out of issues.
3. For [release #34](https://github.com/sthefanoc/cidadezinha/issues/34),
   resolve playtest findings and verify final QA. Promote M4 and M5 through
   separate reviewed branches, verify production and tag the validated
   release. Record deployment evidence separately from GitHub checks.

## M-1 historical integration

Historical snapshot before promotion. Refresh [issues](https://github.com/sthefanoc/cidadezinha/issues),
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

## M0 foundation integrated on staging

Production at `3813cb2025b8c43aee7714dc083a5aee73b4e44c` includes M-1 via
[PR #37](https://github.com/sthefanoc/cidadezinha/pull/37). Staging at
`277aac6de4747d18a2c12082596a76c9454f9722` includes these independent approvals.

| Scope | Review | Approved head | Merge |
| --- | --- | --- | --- |
| Workspace #7 and checks #11 | [PR #36](https://github.com/sthefanoc/cidadezinha/pull/36#issuecomment-8041379412) | `71b68db1edf4cc0462fe292822b368de831ac02e` | `260b79d1569cb762679eeab805ab9cc1f045b721` |
| Languages #10 | [PR #38](https://github.com/sthefanoc/cidadezinha/pull/38#issuecomment-8041460949) | `ac0dab52eb3f6fe053ffa6059f47fb63c4098e95` | `56bd03ff40cb64dfffbbc3b43c9168bbf79950a5` |
| Storage #9 | [PR #40](https://github.com/sthefanoc/cidadezinha/pull/40#issuecomment-8041462371) | `b86188ccc57c8d5e0e2be958ef7bc91f937a3b24` | `4efb1e1557c2c24422b1abbd532d895f4201fd4e` |
| Service #8 and checks #11 | [PR #39](https://github.com/sthefanoc/cidadezinha/pull/39#issuecomment-8041515618) | `90e9ed3bb6611d2a6cfa2a221a4a8b9c48d1590e` | `277aac6de4747d18a2c12082596a76c9454f9722` |

[Staging CI](https://github.com/sthefanoc/cidadezinha/actions/runs/51637404232)
passed, including isolated PostgreSQL migration and constraints. Independent
fresh-clone QA reported eight Node tests, two Chromium tests and the audit
passing. No live deployment or human playtest is verified.

1. Complete #11 checkpoint review and verify the integrated commit before
   freezing M0 for independent promotion review. Keep M1 changes separate.
2. M1 identity and access (#12–13) are active on `feat/cz-009-room-access`.
   Reconcile branches before assigning lobby and chat (#14–15). Verify real
   sessions and room isolation before relying on guest-specific state.

## M1 lobby and chat checkpoint

Production at `c622261e0e8f26a81e339b7e6db4e515d41904a4` contains M0 via
[#43](https://github.com/sthefanoc/cidadezinha/pull/43). Production checks
[passed](https://github.com/sthefanoc/cidadezinha/actions/runs/51638422738).
This records repository promotion only.

| Staging integration | Merge |
| --- | --- |
| #42 guest sessions and invitations | `9f7edaca512b71e7b990bda266d6108afa98e963` |
| #44 room entry and recovery | `458dde513d35eb04e3c2262a9ab88ae0d542ff38` |
| #45 lobby and host transfer | `1ff5319648aa7e1ec4be2b5552cbfa2adf86b2c0` |
| #46 persistent chat | `74569f8ad245b939273a2eaa9dcc4d64730f9165` |

The lobby client branch for #14 and #15 builds on #46. Local workspace
checks and four Chromium tests passed, including three guests switching
presets, chatting in two languages and starting together. Independent
review, hosted checks, staging integration and milestone QA remain pending.
Verify room isolation and host transfer before freezing M1. Starting a
match locks the roster. The first playable turn depends on M2.

## M2 promotion and M3–M4 checkpoint

At the base of CZ-027, production `8f01e6c33f3921260f92ba5e540e410dccdd121c`
contains the playable game via [#56](https://github.com/sthefanoc/cidadezinha/pull/56).
The candidate `59f56e5` passed [staging checks](https://github.com/sthefanoc/cidadezinha/actions/runs/51787676854)
after #47, #50, #49 and #52 integrated. Seeded 3–8 seat matches and
three- and eight-seat browser journeys covered scoring and rematch.

Staging `c4f8ba0edfb170463ae483be08f98f00bb27d7b9` added recovery
service #53. Verify #54 client integration, restart, resume and expiry
before M3 promotion. For M4, check #55 artwork integration, responsive
and language QA, and the [simulation report and remote recording sheet](balance.md).
The 600 simulated matches are independent of the outstanding voluntary
human session in #32. External deployment and human play remain unverified
at this checkpoint. Refresh live PRs and checks before assigning work.

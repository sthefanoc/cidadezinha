# Verification plan

Attach issue, criterion, exact commit, environment, commands, outcomes and redacted evidence to each PR.
Record omitted checks and reasons. A planned test or simulated session cannot prove a real deployment or human playtest.

## Documentation bootstrap

From an assigned checkout run `git diff --check origin/staging...HEAD` after committing.
Resolve relative Markdown links from each changed document, verify paths and compare guidance with the
[specification](technical-spec.md) and [orchestrator instructions](../.agents/orchestrator.md).
Obtain independent review of the current diff. Record when application CI does not yet exist.
Always honor configured required checks.

## Automated gates from foundation onward

Use an aggregate GitHub Actions job named `check`. Require locked installation, formatting, lint, strict types,
unit and engine tests, protocol and locale validation, isolated PostgreSQL migrations and integration tests,
production builds, browser tests and dependency checks. Keep production credentials out of CI.
Exercise real HTTP and Socket.IO services. Run Playwright with separate browser contexts per guest.

| Gate | Evidence required |
| --- | --- |
| M0 | Install cleanly, migrate empty PostgreSQL, probe health from web, render sample card and switch locales in production build. Fail on missing keys, interpolation or plural coverage. |
| M1 | Join three contexts, configure, chat, paginate, verify unread counts, reset readiness and start. Check revoked invitations, late arrivals, unrelated guests, chat escaping, retry and rate limits. |
| M2 | Run seeded six-round games at 3–8 seats. Map every rule, power, design, category and event to implementation and tests. Verify legal actions, private views, score breakdown and rematch. |
| M3 | Race final pledges and rankings, repeat a build, change payload under a used ID and retry stale commands. Verify one resolution and charge. Restart during selection, recover each phase, test host transfer at 60 seconds, expiry at 30 days and pause across time zones. |
| M4 | Verify entry through rematch on phones and desktops in both languages. Obtain fluent review and a remote human playtest. Record duration, bargaining, participation and balance observations separately from simulations. |
| M5 | Independently repeat clean setup, production-mode play, backup, isolated restore and release health checks. Record tag, deployed SHA and authorized URL when available. Track missing external evidence explicitly. |

## Regression cases

- Maintain a rule matrix with ID, interaction, implementation location, test and evidence. Include identical rankings,
  rotating priority, absent targets, optional powers, passes, duplicate buildings, insufficient funds, council
  thresholds, bank payouts, suspension, income, multiple scandals, last-round exceptions, ties and abandonment.
  Assert card conservation, nonnegative balances, one power per turn, immutable submissions and terminal states.
  Compare seat advantage, deadlocks, power usage and scoring across reproducible seeds.
- Inspect actual HTTP responses, socket frames, browser state, history, errors and logs for hidden fields,
  including host, opponent, reconnect and retry paths. Use synthetic secrets and redact artifacts.
  Verify recovery after a lost final broadcast and that a new match exposes no previous secrets.
- Capture desktop and phone screenshots for entry, invites, lobby, chat, board, role selection, cards, newspaper,
  votes, scoring, results, failure and recovery. Check keyboard traversal, focus visibility, touch targets,
  reduced motion, non-color cues, text fit and mid-match locale changes without session loss.

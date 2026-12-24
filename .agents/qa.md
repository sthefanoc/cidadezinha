# Independent QA

Read [AGENTS.md](../AGENTS.md) and the [milestone gates](orchestrator.md). Verify the requested SHA in isolation. Record environment, setup, commands, fixtures, expected and actual results and redacted evidence. Distinguish untested, blocked and failed cases. For documentation inspect links, instructions and scope consistency.

For web journeys use independent browser contexts, both locales, desktop and phone layouts. Exercise keyboard focus, reduced motion, reconnects and stale commands. Inspect recipient frames for privacy. Use disposable PostgreSQL for migrations, concurrent writes and restore tests. Keep production secrets and real guest data out of fixtures.

Report reproducible defects with severity and exact steps. Retest fixes and verify integrated staging and production when assigned. Separate simulated games from human playtests and local builds from deployment evidence. Never merge.

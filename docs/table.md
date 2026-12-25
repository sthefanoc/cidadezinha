# Playing at the table

After the host starts, the newspaper shows the current event. Open **My hand**
to inspect private developments and **Town** to see public neighborhoods.
The first seat rotates every morning. Choose three roles in order, then review
and confirm. The turn banner identifies the active player. On your turn,
use an optional power before building a legal card or passing. Either choice
ends the turn. Open chat to negotiate. Confirm your council pledge in Town.

Expand **Town record** for public votes, income, scandals and power use.
Changing language translates these events in place. After night six, compare
the score breakdowns. The host can return everyone to the lobby for a new
deal. Chat persists through rematches.

## Verification

Run the [setup](setup.md) checks with an isolated migrated PostgreSQL database.
Run `npx playwright test tests/table.spec.mjs` with TEST_DATABASE_URL set to
that database. The three- and eight-context tests play six rounds, exercise
confirmation and cancellation, inspect results and return to the lobby. The
three-player run captures phone and desktop screenshots under test-results.
These use actual server deals. The [engine tests](engine.md) provide seeded
coverage for all seat counts.

The browser consumes the strict [game service](game-service.md) projection.
The server supplies all legal options. Client requests use phase IDs or
revisions and retry ambiguous deliveries with the same command ID. The
private selection resets on phase changes. No engine code is imported.

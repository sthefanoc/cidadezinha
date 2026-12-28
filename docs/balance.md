# Balance and remote playtest

## Simulation baseline

Run `npm ci`, `npm run build` and `node scripts/balance.mjs` from the
repository root on Node 24. The [script](../scripts/balance.mjs) uses
the v1 server engine from staging `c4f8ba0`, with standard rules and
100 deterministic runs per player count. Each run seeds one generator
with 10,000 times the number of seats plus run number (1–100).

Each player ranks three distinct random roles, uses every available
power with a random legal target, builds a random affordable legal
card or passes if necessary, and samples uniformly from legal pledges.
The exercise uses synthetic players only. There is no bargaining.

All 600 matches finished six rounds without a stalled transition.
Assertions check six council resolutions, top scores, joint winners
and conservation of win shares. Win percentages split ties evenly,
in shuffled seat order starting from round one's first seat. Top pick
compares first and last priority **each round**, after rotation.
Mean score is per player. Contributions include all player-rounds,
including those without a spare coin. Funding includes bank votes.

| Seats | Mean score | Win share by starting seat (%) | Top pick first / last in round (%) | Contributed (%) | Funded (%) |
| --- | --- | --- | --- | --- | --- |
| 3 | 27.63 | 30.0 / 32.0 / 38.0 | 100.0 / 80.2 | 48.8 | 58.8 |
| 4 | 26.50 | 20.2 / 22.7 / 26.8 / 30.3 | 100.0 / 67.8 | 48.5 | 42.5 |
| 5 | 28.10 | 28.1 / 22.1 / 20.2 / 16.8 / 12.9 | 100.0 / 59.5 | 46.3 | 59.5 |
| 6 | 26.95 | 17.0 / 14.0 / 11.0 / 13.0 / 27.0 / 18.0 | 100.0 / 49.7 | 47.5 | 47.7 |
| 7 | 28.12 | 17.8 / 14.0 / 16.8 / 8.5 / 14.5 / 11.8 / 16.5 | 100.0 / 42.8 | 48.5 | 66.2 |
| 8 | 27.42 | 11.3 / 10.0 / 11.7 / 12.0 / 15.8 / 10.7 / 10.7 / 17.8 | 100.0 / 30.7 | 47.3 | 52.3 |

| Role ID | Ranked first | Assigned | Unused powers | Used (%) |
| --- | --- | --- | --- | --- |
| mayor | 2011 | 1984 | 0 | 100.0 |
| councilor | 1862 | 1948 | 0 | 100.0 |
| policeChief | 1979 | 1996 | 418 | 79.1 |
| judge | 1959 | 1950 | 1544 | 20.8 |
| banker | 2018 | 1972 | 0 | 100.0 |
| contractor | 2055 | 2034 | 0 | 100.0 |
| journalist | 1992 | 2005 | 591 | 70.5 |
| barOwner | 1898 | 1928 | 0 | 100.0 |
| crimeBoss | 2019 | 1994 | 0 | 100.0 |
| smuggler | 2007 | 1989 | 0 | 100.0 |

## What to investigate

- At eight seats the player choosing last got their first pick 30.7%
  of the time. Two seats never lead a six-round game at this size.
  Ask those players whether their fallback choices were useful.
  Winners vary by initial seat across counts. With only 100 games per
  count, a few ties or lucky draws can move these shares substantially.
- Judge had a legal target in just 406 of 1,950 assignments. Check whether
  players can anticipate suspensions. A used power might still be
  unhelpful, for example a discount with no qualifying build.
- Even-sized tables funded fewer projects than adjacent smaller odd
  tables under this random policy. Check how negotiation changes that
  pattern and whether players help rivals. The strict majority threshold
  requires an extra contribution when moving from three to four players.
- Rankings were sampled uniformly. These counts cannot establish human
  preferences, willingness to cooperate, comprehension or elapsed play
  time. Preserve v1 until human observations support a specific change.

## Remote session protocol

**Pending.** No human result is recorded here. Recruit 3–8 consenting
friends on separate devices, preferably in different countries, with
both English and Brazilian Portuguese speakers. Repeat with eight seats
if possible. Use an authorized HTTPS playtest environment with a fresh
room. Give only the app address to the host. Let them invite everyone,
choose the standard preset and play unaided. Observe without suggesting
moves. Record any help required and the point of confusion.

Time the first start through results, separating paused time. Compare
active minutes with the [30–60 minute target](technical-spec.md).
Ask participants to use chat, switch languages, briefly leave and
return, confirm resumption, check scores and initiate a rematch.
After results, ask whether they contributed to help a rival, why a
power went unused, and whether choosing late felt fair.

### Recording sheet

Copy these fields to a private worksheet per session. Use anonymous seat
numbers and public outcomes only. Collect voluntary preference totals
after the game. Omit names, chat text, private choices, invite links,
cookies and credentials. Publish only consented aggregate findings.

| Session field | Observation |
| --- | --- |
| Build SHA, preset, seat count, languages, device types | |
| Minutes to start, start to results, paused, active, within target | |
| Joined, chatted, switched, recovered, finished, rematched unaided | |
| Assistance, blocked steps, deadlocks and accessibility issues | |
| Initial seat numbers, final score breakdowns and joint winners | |
| Preferred roles in post-game poll and reasons for unused powers | |
| Helped a rival, bargaining outcome, perceived late-seat fairness | |
| Follow-up defect issue, retest and tuning recommendation | |

| Round | First seat | Powers used / available | Contributors / seats | Bank vote | Funded | Active minutes |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | | | | | | |
| 2 | | | | | | |
| 3 | | | | | | |
| 4 | | | | | | |
| 5 | | | | | | |
| 6 | | | | | | |

Record unknown availability as unknown. Confirm the final score against
the rulebook and disclose any incomplete journey. Attach aggregate
results to [#32](https://github.com/sthefanoc/cidadezinha/issues/32)
before closing the human playtest gate.

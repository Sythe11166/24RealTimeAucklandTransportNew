# How errors were missed (researched 30–31 Dec 2026)

Owner, 30 Dec: "do in depth research using past context to determine how you missed errors, and put that into context for future use".
Read: all 110 entries in `PROJECT_ISSUES.md`, the fix history, every failed check on GitHub, the register, and past chats. The short rules are in
`CLAUDE.md` ("Before you say it works"). This is the evidence. Which group a fault belongs to is Claude's judgement; the faults and dates are from the record.

## The numbers
89 of the 110 entries are real faults (the rest are improvements, limits and open questions). **The owner found at least 24 of them himself** (only those where the log says so).

| How it got past | Faults | Found by the owner | Example |
| --- | --- | --- | --- |
| The check looked for the wrong thing, or not the way he sees it | 21 | 6 | Night rain tested in heavy rain at full brightness; on a real night the drops were invisible (110) |
| A case nobody listed | 19 | 3 | A news story about four teams (102); a days-old result shown as news (031) |
| Only tested once, alone and at rest | 15 | 4 | The stop was changed and "Your routes" kept the old stop's news (103); a logo gone on the second visit (077) |
| Outside data believed, never compared | 8 | 4 | VLR's "utc" stamp is New York's clock: every match five hours early (106) |
| "OK" while nothing useful came | 8 | 3 | Three days without general news, reported as "ok" (105) |
| Judged by rules, not by eye or purpose | 7 | 4 | A tile repeating the card's own big number (074) |
| The test itself was wrong | 7 | 0 | Checks that only passed before 10pm (109) |
| Seen, but nothing to reach it with | 4 | 0 | A setting with no switch (094) |

## Six habits behind them
1. **I tested my own assumption.** The pretend data was written from the same belief as the code, so both were wrong together and the test agreed. Match times: 18 days live, with a test the whole time.
2. **A clue was written down and parked.** ISS-028 logged on 15 Dec that a match time disagreed with VLR's page: "hypothesis, unverified". Nobody went back until 30 Dec. It was the five-hour fault.
3. **An odd failure was re-run until it passed.** On 24 Dec `guard` and `smart` each failed once on GitHub, passed on a second go, and the pull request went on with "I haven't found the cause". The logs said why: both measured a card that was still moving. A week later `smart` stopped a release for a second, different reason of the same kind (a race).
4. **The first cause that fitted was taken.** Grey on white cards was "fixed" on 19 and 20 Dec and came back on 30 Dec, because each fix treated one way in. The bus pills, the news and the rain each had a wrong first theory too. What ended it every time was logging what really happened.
5. **I looked where it was easy, not where he is.** Full brightness, daytime, heavy rain, 50 cm from the picture, Chromium. He is 5 ft away, at 50% night brightness, in drizzle, on an iPad.
6. **A remark wasn't taken as a report.** "This doesn't display often" was a fault: the Day off card could never suggest the best leave (108).

And one about rules: the owner had already written, on 14 Dec, that finding obvious faults after a "professional check" was not acceptable. The rule was in the repo, and 75 of the 89 faults were logged after it, 23 of them found by him. **Advice doesn't catch anything; a check that runs by itself does.** So each habit below has one.

## What now catches each
| Habit | Caught by |
| --- | --- |
| Outside data believed | `docs/OPEN_QUESTIONS.md` lists every outside value, what we take it to mean, and what it was compared with |
| "OK" while empty | Every reader can fail, and a failure stands until a pass works: `general.py`, `feeds_test.mjs`. **Found by this research: the video reader could never fail.** Fixed 31 Dec |
| Parked clues | `python3 tools/open.py` (start of every session) prints questions past their date |
| Only at one hour | Checks without a clock of their own always run at the same pretend time; `run.py hours` tries five others. It caught the bus check failing after 11pm, minutes before that stopped a release |
| Measured mid-movement | `guard.py` and `smart.py` wait until nothing moves, not for a number of seconds |
| Not seen as he sees it | `rain.py` measures what is left at 5 ft in drizzle, light rain and rain at 25, 50 and 100% night brightness. The rain also runs on a Mac, which draws the way the iPad does |
| Tests that can't fail | `mutate.py` (24 Dec) |

## What still can't be caught here
The iPad itself: its speakers, its heat, its real brightness, live AT answers, and whether something looks or sounds right to him. Say so each time, and ask for one specific look, not "let me know if anything is off".

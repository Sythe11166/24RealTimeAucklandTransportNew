# Testing register

What each check proves, what it can't, and the latest results. Commands run in `tests/tools/` (see `CLAUDE.md` › Testing for options).
**Live vs mock:** most checks use fixtures and fake clocks, because the AT, Finnhub and Spotify keys live only on the iPad. Anything verified against real services is marked **live**.

## The checks

| Check | Proves | Data | Doesn't prove |
| --- | --- | --- | --- |
| `guard.py` | Nothing clips or overflows on 10 iPad sizes (incl. the owner's 1188×863) × 3 modes × bus and Leave now states | Mock | Real AT data shapes beyond the fixtures |
| `err.py` | The page loads with no script errors | Mock | Errors that only appear with live keys |
| `now_moments.py` | Each Now moment picks the right lead at a fake time; no clipping | Mock AT + weather | Real timetables |
| `atmock.py` | The full bus flow against a mocked AT API | Mock | Live AT behaviour (e.g. it found the 400 on `hour_range=8` only on the real iPad) |
| `stale.py` | Every card shows its stale state without clipping | Mock | |
| `net_watch.py` | Network watch finds, merges and learns timetable changes; mock refuses >4 h windows like AT | Mock | Real AT service alerts wording |
| `bo1.py` | Bo1 Valorant matches show rounds, Live vs Final from the lists | Fixture | Every VLR page layout |
| `pocket_logic.py` | Pocket's favourite-team rules (today/yesterday in Auckland time, finish time, live ≠ result, future ≠ result, starting soon, no score = no result, empty state), trip times in Auckland time, a forecast that doesn't cover the hours isn't shown. **Runs the browser in UTC** | Fixture | |
| `pocket_shots.py` | Every Pocket tab and state at 402/375/440 wide, big text; nothing spills | Fixture + fake forecast + fake iPad answers | Real photos and logos (served as a placeholder) |
| `qa.py pocket` / `qa.py ipad` | Text sizes, WCAG contrast (against a text-free screenshot), 44 pt targets | Fixture | Contrast over real news photos |
| `shots.py` | Screenshot comparison against approved images (15 iPad + 17 Pocket screens) | Fixture | Anything not in the set (see ISS-009) |
| `ntfy_srv.py` + `ntfy_e2e.py` | iPad and phone talking through a relay end to end: first answer time, rain controls, home today | Mock relay (not ntfy.sh) | ntfy.sh rate limits in practice |
| `remote_sec.py` | The iPad refuses replayed, stale, wrong-direction, unknown and junk commands | Mock | |
| `xss.py`, `csp.py` | Poisoned data renders as text; no CSP violations | Mock | |
| `offline.py` | The service worker serves the page with the network off | Real localhost server | |
| Silas `RouteWatch`/`Team`/`next_buses` | Answers and voice phrases (stub network, real valorant.json) | Mock + fixture | Speech recognition; the PC run (owner restarts Silas) |

## Latest results

| Date | Change | Results |
| --- | --- | --- |
| 14 Dec 2026 (22:50) | Heat check in Diagnostics | Real minute in desktop Chromium (wake moment): 12 ms work (0.02%), stall 0 ms, 0 forever animations; overnight log rendered with sample hours; `err` []; `csp` 0; `sounds`, `stale` ok; `shots.py ipad` 0 changed. **Not yet read on the iPad** |
| 14 Dec 2026 (21:45) | Night screen tile, Valorant menu/strip, long names, veto line | New moments `vwide` (favourite live, wide view with real player rows + veto), `vlong`/`vlongw` (longest names); overlap audit across the page at 6 sizes: only designed overlaps left; tile tap starts the night screen (DM.on true); `shots.py ipad` 15 screens: wind (tile) + vlive (menu) changed, vwide new, inspected → approved; `guard` 270/0; `err` []; `stale`, `sounds` ok; `xss` 0; `csp` 0; `bo1` no errors. **Live:** Herald world stories on the data branch (10, with photos); data loop restarted and re-queuing |
| 14 Dec 2026 (late) | Truncation audit, headline line height, short-stack YouTube, loop keep-alive | `now_moments.py` all moments at 1188×863 + 5 small sizes with `TRUNC`: only designed one-line ellipses left (YouTube title); `shots.py ipad` home 0.55% (headline line height) → approved; `guard` 270/0; `err` []. **Live:** data branch confirmed via GitHub's API (my local copy had been stale: a false alarm, corrected) |
| 14 Dec 2026 (night) | Journey lead views, Valorant lead spacing, Herald world stories | `shots.py ipad` 14 screens: wake/alert/wind/home changed (lead card only, inspected) + `vlive` new → approved; truncation check on the lead views at 1188×863 + 5 small iPad sizes: none; `guard` 270/0; `err` []; `stale` ok; `sounds` ok; `xss` 0; `csp` 0; `pocket_shots` []; `shots pocket` 0 changed; `pocket_logic` ok incl. World = RNZ + Herald, no duplicate headline; `qa.py ipad`: nothing in the new views. Herald feed **not yet live-verified** |
| 14 Dec 2026 (evening) | Late screen, Next hours labels, Silas dates, mockups | `shots.py ipad` 13 screens: `late` new → approved; `home` changed 0.06% (hour labels only) → approved; `guard` 270/0; `err` []; Silas `Team` stub test (yesterday / on Saturday / on 4 December, finished match not "next"); mockup boards rendered in Chromium, no text overflow |
| 14 Dec 2026 | Pocket date/time correctness (ISS-001 to 005); docs | `pocket_logic` ok (10 rules + list labels + trip times + old forecast); `pocket_shots` problems []; `qa.py pocket` 0; `shots.py` 4 changed → inspected (intended: day labels, corrected weekend forecast) → approved; `net_watch` ok; `err` []; `csp` 0; `xss` 0; `remote_sec` ok; `ntfy_e2e` first day 0.3 s, rain 1 h, home today ok |
| 13 Dec 2026 | Pocket 2, night cards, tomorrow card | `guard` 270/0; `err` []; `csp` 0; `xss` 0; `pocket_shots` []; `qa.py pocket` 0; `net_watch`, `remote_sec`, `sounds`, `stale` ok; `atmock` ERRS []; `now_moments` all clean; `shots` 17 new Pocket approved, iPad 0 changed |
| 13 Dec 2026 | Silas 2 | Stub tests of answers and phrases; **live**: the PC's background route check ran against real AT (8 days learnt, weekdays identical). Accent issue ("roots") found in the real log and fixed |

## Verified live (not just mocks)
- GitHub data loop output (valorant.json, newsimg.json, heartbeat.json) read directly from the data branch.
- GitHub Pages deploys (Actions status).
- Silas's route check against real AT on the PC (13 Dec), and his log of real voice commands.
- **Not verified live by Claude:** the iPad's AT, Finnhub and Spotify calls; Open-Meteo from the phone; ntfy.sh with the real pairing. These are checked by the owner's use and the iPad's Diagnostics screen.
| 15 Dec 2026 | yt.mjs with a mocked YouTube answering 503 to everything: keeps 2 recent known videos, drops the 9-day-old one (mock) | Settings rain text: err.py [], shots ipad 0 changed | Mockup boards: render-checked in Chromium, 0 overflows |
| 15 Dec 2026 | vfuzz.py: 27 broken/odd valorant.json files through valData on the iPad, every page drawn: found 2 crashes (fixed), then `vfuzz ok` (mock) | pocket_fuzz.py: same files in Pocket's VCT tab: found NaN (fixed), then `pocket fuzz ok` (mock) | Live data audit: 3 matches checked against VLR (scores and maps exact; start times 30 min off, unverified); shots caught a regression in the wide view's player rows from the first clean-up (fixed before merge) |
| 15 Dec 2026 (night) | vpages.py (new): every Valorant page at 1188×863, tap → wide view, swipe, favourite auto-wide: `vpages ok` (mock) | guard 270/0, err [], csp 0, xss 0, vfuzz ok, stale ok, shots approved | Best map parser: LIVE-verified from the data loop log (9z Globant Haven 66-46, LEONES Lotus 4-0) | iPhone widget: widget checker passed all sizes with today's real data + an injected live match (layout computed, not on a phone) |
| 15 Dec 2026 (late) | routes.py (new): both cards, 4 cases × 1188/tall/short, no clipping, no touching labels: `routes ok` (mock) | net_watch ok, err [], csp 0, xss 0, guard 270/0, pocket problems [], shots: Pocket Today approved (new card) | iPhone widget re-checked with the real data file |
| 15 Dec 2026 (night) | vpages.py new case `favold` (Sentinels result 53 h old + a newer result): result page shows the newer match: `vpages ok` (mock) | vfuzz ok, err [], guard 270/0, shots ipad 0 changed | vfuzz/vpages failed after 10pm only because the night screen covered the card on the real clock; both now set dimOn off (test fix, not a page fault) |
| 16 Dec 2026 | Fit sweep (new `SWEEP=1`): every page of every card, 22 moments at 1188×863: 9 cut texts before, `SWEEP 0 cut` after; `STRESS=1` (40% longer text): 79 → only test-made doubled words left (mock) | Long YouTube title and long headline: whole, no cut (mock) | err [], guard 270/0, csp 0, xss 0, vpages ok (countdown + new favold), vfuzz ok, stale ok, routes ok, net watch ok, sounds ok; shots: 12 iPad screens changed (news headline only, YouTube title whole), approved | Rain no-tap change and the loop's non-VCT map read: logic only, not on the iPad / not yet seen in a loop run |
| 16 Dec 2026 (evening) | vpages new `favnone` (favourite in no list) and `favteam` (team page only): team page shown both times (mock) | Weather lead: longest rain headline fitted beside the icon (16 px gap), chips dropped whole; rain tile 'Raining' kept at 29.5 px after the one-line fix; news frost follows short and long headlines (mock) | After Pocket removal: err [], guard 270/0, csp 0, xss 0, vpages ok, vfuzz ok, stale ok, routes ok, net watch ok, sounds ok, shots ipad 0 changed | 2-hour rain file: 7200 s, seamless joins at the loop points (made from the iPad's loop); the Shortcut itself is untested on the iPad; loop's followed-team fetch not yet seen in a loop log |
| 16 Dec 2026 (night) | routes.py rewritten: 10 route states × 4 stack sizes (1188, tall, short 134, tiny 115) + LONG names: `routes ok` both (mock) | guard 270/0 (after fixing an 11-inch portrait clip found by it), err [], csp 0, xss 0, stale ok, net watch ok, shots ipad 0 changed | iPhone widget: checker with a VCT live match and with Sentinels live outside VCT (both pick the live match, nothing cut) and with today's real data (passes; published) |
| 16 Dec 2026 (night) | New qol.py: prev/ loads with no errors and its pill returns to the newest; root follows glVer; Go back needs two taps; problem log finds a cut line and the report carries it + heat; night rain hint shows and clears; live edge on/off; update reload held at night: `qol ok`. routes.py taps every route card in all 4 sizes for the full text (fits, inside the card, stack held, closes): `routes ok`. vpages ok, vfuzz ok, guard 270/0, err [], csp 0, xss 0, stale ok, net watch ok, sounds ok, shots 1 changed (vwide: live edge, approved) (all mock) | |

# GlanceOS (Glance): handbook for Claude

An always-on iPad dashboard for one flat in Auckland. iPad Pro 12.9", Home Screen app, window 1188×863 landscape, read from 5 ft. GitHub Pages
from this repo: https://sythe11166.github.io/24RealTimeAucklandTransportNew/ · How each part works: `docs/REFERENCE.md` (grep it, don't read it whole).

## How we work (owner, 31 Dec 2026: fed up with slow changes and errors)
- **No new features until 14 Jan 2027.** Only what he sees go wrong, and what he asks for by name. Offer to remove before offering to add.
- **A small fix takes about 10 minutes in all.** Do what was asked; don't audit, research or build extra checks around it. Something else you notice: one line in the reply.
- Start from what really happened: his photo, his "Something's wrong" report (Settings, js/wrong.js) or the loop's log on GitHub. Don't guess from pretend data.
- If a request is big or open-ended ("check everything"), say what it costs and offer the smaller version first.
- Redesigns: show pictures of options and a recommendation first. When he corrects a pick, the latest words win.
- Say plainly what wasn't tested on the iPad. Keep replies short.
- Records: one line per fault in `docs/PROJECT_ISSUES.md`. Nothing else unless he asks. Keep this file under 9,000 characters; detail goes in REFERENCE.

## Making a change
1. `git fetch && git checkout -B <branch> origin/main`, then `python3 tools/build-prev.py` (keeps the "go back" copy one version behind).
2. Edit. `JOBS=4 python3 tests/tools/run.py small` (1 minute) plus the checks for what you touched (`run.py guard stackx`; names in run.py). A screen changed: `tests/tools/shots.py`, look at the picture, `shots.py approve <name>`.
3. A real fault gets one case in an existing check, seen failing first. A new check file only when nothing fits.
4. Push, open a pull request (`gh api`), wait for `quick` and `webkit` (minutes), squash-merge.
5. The whole set runs on GitHub every night (`checks.yml`, about 3am NZ). First thing in a session: `gh api "repos/Sythe11166/24RealTimeAucklandTransportNew/actions/workflows/checks.yml/runs?event=schedule&per_page=1" --jq '.workflow_runs[0]|.conclusion,.html_url'`. A failure there comes first. Don't run the whole set here.

| Touched | Also run |
| --- | --- |
| Layout, text, a card's look | guard, shots; stackx or focus or vpages for that card |
| Stack, order, coming forward | say, stackmove, stackx, smart |
| Bus, routes, the stop | bus, net_watch, stopswap, routes |
| Night or away screen, rain | night_read, wake, night, rain |
| Spotify · Valorant · start-up · data loop scripts | music · vpages, bo1, vfuzz · boot · general, feeds |

## Hard rules (owner)
- **Security:** nobody may control the iPad or PC through this. The iPad never sends commands to the PC. Never print or commit keys, the bridge address or his stop. Outside text always goes through `esc`. A new outside service must be added to the CSP in index.html.
- **Free.** No paid services, no AI calls while running. **Cool and quiet:** little CPU and network, no sound after dark unless he starts it (flatmate is a light sleeper).
- Nothing clips, overflows or ends in "…". No low-res pictures. Brand logos only from official files, never redrawn, no plate or glow behind them.
- Spotify is read-only. Silas (his voice assistant) is on the PC only. Don't work round a site's robot check.

## What he cares about
Reads from 5 ft with room around it: less text, bigger. Colour from the subject or white, not navy by default. Motion like the iPad's own. Smart but quiet: it speaks only when it changes what he does. NZ English, sentence case, no emoji. Design: cards radius 28 without borders, the dock is the only glass, orange means "now" only, nothing under 15 px, tokens in css/tokens.css (generated).

## Code rules
Classic scripts sharing one scope, loaded in the order in index.html.
1. Page changes go through `js/rotor.js`. Anything that wants attention is a row in `js/say.js`.
2. Animate only `transform` and `opacity`. Measure before a move, never during it.
3. No new timers: `every()`. Caches have a limit. Nothing is fetched or moved while hidden or on the night screen.
4. A source that fails keeps its old data, says so (`srcBad`) and retries. A warning names what failed, and only when it lasts long enough to matter.
5. Nothing outlives its facts: what an outside source said (playing, live, disrupted) needs its own end. After an `await`, check the stop or team is still the same one.
6. Never trust an outside field by its name: compare one real value first (VLR's "utc" was New York time).
7. Days: `dsNow(n)`, `dsAdd(ds,n)`, never 864e5. "Day off?" is `dsOff(ds)`. Tomorrow's forecast is `dayW(ds)`.
8. When something goes, its code, styles and checks go too (`tools/unused.py` says none / none).

## Where things are
`js/`: boot start-up · core helpers · rotor page changes · sky weather · news · valorant · home dock and stack pages · rain · media Spotify, sound, night screen · transit bus, routes, stocks · now big card · stackx day off, calendar, inbox · plan washing, leave · smart tomorrow, clashes, washing timer · care needs you · say what may interrupt · app Settings, start · selftest · wrong the report.
`scripts/` + `.github/workflows/valorant.yml`: the data loop, every 5 minutes or so, writes to the `data` branch (`git fetch origin +refs/heads/data:refs/remotes/origin/data; git show origin/data:data/heartbeat.json`). YouTube refuses its feeds most evenings, about 5 to 9pm; it comes back by itself.
Settings and keys live only in the iPad's localStorage. His real iPad can't be reached from here.

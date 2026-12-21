# GlanceOS (Glance) — project handbook for Claude

Read this first. It replaces re-reading old chats.

## How we work (owner's brief, 14 Dec 2026): read `docs/working-agreement.md`
- Act as designer, engineer, QA and product owner: investigate first, set acceptance criteria, implement, verify against them, check regressions. Never claim something is tested or live-verified unless it was (keys live only on the iPad: logic is proven with mocks; say so).
- Minor improvements: go ahead and record them. **Major redesigns: 3 genuinely different mockups + a recommendation, approved before building.**
- Validate visually: render the real page, compare before/after screenshots (`shots.py`), check day, night, rain and big text.
- Keep the records current with every change: `docs/PROJECT_ISSUES.md` (defects, risks, hypotheses, with evidence), `docs/DESIGN_DECISIONS.md`, `docs/TESTING_REGISTER.md` (what was run, mock vs live), `docs/PROJECT_ROADMAP.md` (status; the plan Doc has the detail), `docs/KNOWN_LIMITATIONS.md`. A defect found once: check whether its root cause exists elsewhere.
- Report as Findings · Decisions · Verification · Remaining limitations · Recommendations, separating confirmed defects, risks, recommendations and unverified assumptions.

## What this is
- An always-on iPad dashboard ("Glance", becoming **GlanceOS**) for one person's flat in Auckland, NZ.
- Device: iPad Pro 12.9", added to the Home Screen, read from about **5 ft away**. Landscape and portrait.
- Hosted on GitHub Pages from this repo (`Sythe11166/24RealTimeAucklandTransportNew`): https://sythe11166.github.io/24RealTimeAucklandTransportNew/
- Plan: "GlanceOS: the plan" (Claude Doc) https://claude.ai/artifact/TTpxSQG8BZfNTHjew8EAhs
- Brand book: GlanceOS design system https://claude.ai/artifact/Az9u3TZaRCYjM8mNX9J4Zc (logo concepts canvas: https://claude.ai/artifact/NjCsMnEFp2m3HuWykkpqHw)

## Files
| Path | What |
| --- | --- |
| `index.html` | The dashboard's markup (~160 lines); loads `css/` then `js/` in order |
| `css/tokens.css` | Brand tokens, **generated** by `python3 tools/build-tokens.py` from `tools/glanceos-tokens.json` (design system tokens.json). Don't hand-edit |
| `css/glance.css` | All dashboard styles (fonts at `../fonts/`) |
| `js/*.js` | Classic scripts sharing one global scope, loaded in this order: `core` (helpers, LS, GOS, SRC) → `sky` (time, sky, weather) → `news` → `valorant` → `home` (island, tiles, smart stack) → `media` (Spotify, rain, phone remote) → `transit` (markets, bus, Leave now) → `now` (Now engine) → `app` (Settings, Diagnostics, system, start-up). Not ES modules on purpose: tests call globals |
| `js/stackx.js` | Day off, Up next, Inbox stack pages + the Google bridge reader (loaded after now.js, before app.js) |
| `tools/google-bridge/` | `Code.gs` + `appsscript.json`: the owner's read-only Apps Script (Gmail + Calendar advanced services, read-only scopes, key check, 4-min cache). Setup: `docs/google-bridge.md` |
| `glanceos.json` | Public, non-secret settings (routes, walk, `offline`, `flags`). Read by the page (and Silas). Never keys, and nothing that locates the user: the stop lives only in the iPad's localStorage (Settings › Bus) |
| `sw.js` | Offline layer: same-origin only; HTML/JS/CSS/JSON network-first (8 s → last good copy), fonts/icons cache-first; audio and Range requests untouched. `"offline": false` in glanceos.json unregisters it. Bump `C` ('glanceos-vN') if the strategy changes |
| `scripts/heartbeat.mjs` | Writes `data/heartbeat.json` each loop pass (only when results change or 30+ min old). Page warns "Data loop" when older than 60 min; shown under Settings → Diagnostics → System |
| `scripts/valorant.mjs` | VCT/VLR data → `data/valorant.json`, minified (`v` = VCT flag; `xl/xu/xr` = non-VCT). Since 11 Dec 2026 no bracket, event pages, standings, team map stats or reddit: the user only uses Live, Upcoming, Result, Favourite team and the wide view |
| `scripts/newsimg.mjs` | News photos, transport news (`tr`, photo stories only), **RNZ's stories (`rnz`)** and the NZ Herald's world stories (`wd`, Pocket's World only, since RNZ's World feed is thin) → `data/newsimg.json`. The iPad no longer uses rss2json or any third-party news service |
| `scripts/yt.mjs` | YouTube via `data/yt-channels.json` (string = group main, `{h,g}` = group e.g. `transit`) → `data/yt.json` |
| `scripts/brand.mjs`, `scripts/logoclean.mjs` | Team logos/colours |
| `.github/workflows/valorant.yml` | Data loop: ~23 min run that **always** re-queues itself (since 14 Dec 2026; it used to stop when no match was due and the cron skipped hours); `git pull --ff-only` each pass, so merged script changes are picked up mid-run. Publishes to the **`data` branch** as one replaced commit (never commits to main) |
| `data` branch | The loop's output: `data/valorant.json newsimg.json yt.json heartbeat.json logos/`. The page reads it from `https://raw.githubusercontent.com/<owner>/<repo>/data/data/` (`DATA` + `dataUrl()` in core.js; `data/` locally and in tests). Main's `.gitignore` keeps these out of main; test copies live in `tests/fixtures/data/` (test servers map `data/*` there via `FX`) |
| `brand/` | GlanceOS logo SVGs from the design system (wordmark dark/mono-white, icon). Used by the start-up screen (`#boot`), the Settings card, the clock-tile wordmark (`#upd .uwm`, white when `html.warm`) and the night screen (`.nwm`) |
| `icons/` | App icons (`glance-*.png` = GlanceOS Horizon icon, full-bleed; `rain-*.png`), `vct-mark.png` fallback |
| `fonts/` | Inter + Inter Display (Latin subset, woff, OFL) — `--ft` text, `--fd` display in index.html |
| `tests/tools/` | Playwright checks (see Testing); all block service workers except `offline.py` |

## Hard rules (from the owner — never break)
- **Security:** nobody may control the iPad or PC through this. The iPad never sends commands to the PC. Never print or commit secrets/keys (AT key, Finnhub, Spotify live in iPad localStorage only).
- **Free:** no paid per-use services or run-time AI calls.
- **Heat > features.** Keep CPU/network low; render only on change.
- **Quiet at night:** flatmate is a light sleeper. No sound after dark unless the user starts it.
- **Nothing ever clips or overflows**, any size/orientation/data state.
- **No low-res or poorly designed visuals** (especially news). Brand logos only from official files, never redrawn, never upscaled.
- **Spotify read-only.** Keep existing design unless asked; show concepts/mockups before redesigns.
- Silas (voice assistant) lives on the **PC only**; never add him back to the iPad.

## Security (sweep 12 Dec 2026)
- `index.html` and `remote.html` carry a Content-Security-Policy meta: scripts only from this site (no inline scripts, no `on*=` handlers), data only to AT, Open-Meteo (+ its place search), Finnhub, Spotify, raw.githubusercontent.com (the data branch) and script.google.com / script.googleusercontent.com (the owner's Google bridge, 20 Dec 2026). **Adding a new outside service means adding its host to `connect-src`**, or it fails silently. Inline styles are allowed.
- Workflow: actions pinned to commit SHAs, npm packages exact (`cheerio@1.2.0 sharp@0.35.6`) with `--ignore-scripts`. Bump deliberately.
- Outside text is always escaped (`esc`). `tests/tools/xss.py` poisons every feed and data file with HTML/script payloads (must print `xss hits 0`); `csp.py` runs the page, Settings, night and away screens under the CSP (must print `csp violations 0`).
- Silas: panel server on 127.0.0.1 only, random key + Host check; reads glanceos.json read-only.

## Design (GlanceOS brand — concept 1 "Horizon")
- Cards float with no rims/borders; the **dock is the only liquid glass**. Card radius 28, dock 36, pills 999, 8 pt spacing, 16 px gutters.
- Palette: sky-900 #0A1F4A, sky-700 #0D2A5C, sky-500 #1D4F9A, sky-400 #3B82D6, sky-200 #6AA6E6, sun #FFD9A6, horizon #FF8A00, ember #E8650F, ember-800 #C24A0A, night #0B1426. Orange = "now" only (~10%). Only vertical sky/ground gradients.
- Type: Inter Display (≥28 px) + Inter. Far-view labels ≥30 px, hero numbers ≥72 px, nothing under 15 px. Tabular numerals, sentence case, NZ English, no emoji.

## Key code concepts (js/)
- `svFit()` bus-card fitting (hide scheduled time → drop pills → clamp dest → scale `--k` ≥0.62 → drop pills one at a time from the end (seats, late, dot) → drop "stops away"; only then "Bus card" error), ResizeObserver. The user's iPad window is **1188×863** (Home Screen app); it is in guard.py's sizes (`L13w`, 270 checks), `SIZE=1188x863 HEAD="…" python3 atmock.py` (DBG=1 prints which bus-row part overflows) and `SIZES=w python3 now_moments.py`.
- `vhFit` screen-height fix with hysteresis (no visualViewport listener — it caused popping).
- `sepCards()` keeps cards ≥16 L* from the sky (10 when both dark) with a hue-preserving inset overlay.
- `tlLeave()` Leave now tile uses `IS.busAll` (every bus in the next 2 h); `busDraw()` still shows only the next **2** on the card (`IS.bus`). Tests that set `IS.bus` by hand must also set `IS.busAll`.
- Heat check (owner, 14 Dec 2026; Settings › Diagnostics › Heat check): `HEAT` (core.js). `safe()` and the one-second `beat()` time their own work (top-level only, so nothing is counted twice) and the beat records how late it fired (longest stall: catches heavy drawing); `heatRoll()` every minute keeps {work ms, stall, forever-running animations, rain AudioContext state, top 3 jobs (repeating jobs named once by `evName`/`EVN`: Weather, Stocks, Spotify, Smart stack…)}; an hourly summary of 24 hours is saved in LS `heat` (one write an hour). Under 1% of the minute = cool. Measured in desktop Chromium: the busy morning moment used 12 ms in a minute (0.02%). Not yet measured on the iPad.
- Global `fetch` wrapper with 20 s abort; 4am reload (`rld`), never during rain or Settings.
- localStorage keys of note: `at fh walk stop off busUsual away awayEnd homeDay leaveTo routes vfilt vfav binF_* binA_* rsend rsvol cmOn cmOff dimOn eco`.

## Workflow
1. `git fetch && git checkout -B <branch> origin/main`
2. Edit; `node --check` any changed .mjs; run the checks below.
3. Push, open a PR with `gh api`, squash-merge. Commits end with the session's Co-Authored-By/Claude-Session lines; PR bodies with the 🤖 line.
4. For data-script changes, wait for the next loop and confirm the files on the data branch: `git fetch origin data && git show origin/data:data/heartbeat.json`.

## Testing (`tests/tools/`, Python + Playwright Chromium; screenshots go to `$OUT`, default /tmp/glance-shots)
| Command (run inside tests/tools) | Checks |
| --- | --- |
| `python3 guard.py` | Layout guard: 10 iPad sizes (incl. the user's 1188×863) × 3 modes × bus × Leave now states — must print `checks 270 failures 0` |
| `python3 err.py` | No page errors on load — must print `[]` |
| `python3 atmock.py` | Full page with a mocked AT API (real bus flow) + screenshots |
| `python3 full.py` | Full-page checks |
| `python3 soak.py` | 24-hour fast-forward: errors, node counts |
| `python3 leave_now.py`, `stack.py` | Leave now states; stack cards (YouTube etc.) screenshots |
| `python3 now_moments.py [moment…]` | Now engine: each moment at a fake time, mocked AT + weather; prints moment/lead + clipping (`SIZES=1` for small iPads; `WXSHOT=1` saves each weather page as `wx_<moment>_<size>_<page>.png`; `LEADSHOT=1` saves the Now lead card as `lead_<moment>_<size>.png`) |
| `python3 offline.py` | Real localhost server: sw.js installs, then the page loads with the network off |
| `python3 net_watch.py` | Network watch with fake timetables for 8 days + a planned detour: changes found and merged across days, normal days learnt, stack card short/tall; must print `net watch ok` |
| `python3 qa.py [ipad] [pocket]` | Quality bar audit: text under 15 px (iPad) / 12 px (Pocket), contrast under 4.5:1 (3:1 large) against a screenshot with all text hidden, tap targets under 44 pt; six iPad moments + Settings and every Pocket screen. Report in `$OUT/qa.json`. Pocket is at 0; iPad leftovers are mostly sampling noise on light tiles and the Valorant map pills (kept small on purpose: bigger overflows the 9-size guard) |
| `python3 bo1.py` | Bo1 Valorant matches: live shows the map's rounds, a won Bo1 shows Final with the map (rounds when VLR has them); screenshots `bo1_*.png` |
| `python3 sounds.py` | Leave/Done fire once with their notes, nothing in quiet hours, night ceiling |
| `python3 xss.py`, `python3 csp.py` | Security: poisoned data renders as text only; no CSP violations |
| `python3 shots.py [ipad\|pocket]` | **Screenshot tests (Cycle 6).** 15 iPad screens (wake, alert, day, home, eve, wind, sat, sun, night, late, vlive, vwide, away = `daywork`, Settings at 1188×863, day in portrait) compared with the approved images in `tests/shots/` (half size). Must print `0 changed 0 new` on main |
| `python3 vfuzz.py` | Valorant data stress test (15 Dec 2026): 27 broken/odd valorant.json files through the real data path, every card page drawn; no errors, no undefined/NaN, nothing clipped. Must print `vfuzz ok` |
| `python3 routes.py` | Your routes cards (E), 10 states × 4 stack sizes, plus the tap-for-full-text panel; no clipping or touching labels; must print `routes ok` |
| `python3 night.py` | A whole night fast-forwarded (night screen, rain tap, 2 h timer, a 4am reload); `END=` sets the rain end |
| `python3 qol.py` | Go back (prev/), problem log + report, night rain hint, live edge, night reload hold; must print `qol ok` |
| `python3 stale.py` | Stale state: every card made stale at 1188×863 and portrait, labels present, no clipping; must print `stale ok` |
| `python3 selftest.py` | The Diagnostics self-test passes on the test page, its rows/buttons/report exist, Show the motions closes Settings and rolls numbers; must print `selftest ok` |
| `python3 stackx.py` | Day off / Up next / Inbox with a mocked bridge: each page short, tall and natural (nothing outside, no …, nothing under 15 px, no cut lines, no grey wash on white cards), hide rules (no unread, nothing left today/tomorrow, holiday >14 days), event in 15 min leads, new mail comes forward once, poisoned data, no fetch on the night screen, music + event; must print `stackx ok` |
| `node bridge_test.mjs` | The Apps Script with fake Google services: key gate, read calls only, no addresses, declined/hidden skipped, cache; must print `bridge ok` |
| `python3 motion.py` | Motion: stack dots per page/grouped, rolling numbers, pops once, glide, tile change, quiet hours; must print `motion ok` |
`clip.py` holds the shared SETUP/AUDIT (clipping across all ancestors) that the others import, and `TRUNC` (text cut by an ellipsis/clamp or squashed below its line; `now_moments.py` prints it as `CUT [...]`: only designed one-line fallbacks should appear).
- Checking the data branch: `git fetch origin +refs/heads/data:refs/remotes/origin/data` (it is force-pushed; a plain fetch can leave a stale copy) or `gh api repos/<owner>/<repo>/branches/data`.

### Approving screenshots (Cycle 6)
- Any change that alters a screen makes `shots.py` print `changed <name> x% of pixels -> $OUT/shots/<name>_compare.png` (approved | new | changed pixels in orange). It exits 1 until approved.
- Look at every compare image (and show the user anything that isn't an intended change), then `python3 shots.py approve` (all changed) or `python3 shots.py approve ipad_day_W` (named ones), and commit `tests/shots/` with the change.
- Changed = more than 0.05% of pixels moved by more than 40 levels. Runs are deterministic: `now_moments.py` uses a fake clock and `FREEZE=1` makes every animation jump to its end state (`animation-duration:0s`; pausing animations instead left fade-ins invisible).
- `now_moments.py` 'day' and 'settings' now run with away off (`away:'0'`): at 11am on a weekday the away screen covered the page; `daywork` is the away screen.

## Reverting
- The pre-GlanceOS dashboard is kept on branch `glance-classic` (commit 3aa6658, 11 Dec 2026). To revert the look, restore `index.html`, `remote.html` and `icons/glance-*.png` from that branch in a PR; keep data files.

## Now engine (js/now.js, shipped 12 Dec 2026)
- `nowMoment()`: wake (weekday cmOn–cmOff) · wind (an hour before dimOn, 11pm latest, to 2am) · wkd (Sat + Sun before noon: **no bus**, `main[data-nobus]`) · sun (Sun noon–7pm: bus back, user visits parents) · home (weekday 4:30–7pm) · eve (7pm on) · day.
- `nowLead()`: interrupts first (cancelled bus on your route in wake/sun → bus 'alert'; favourite live and no wide view → vg), then wake → bus 'leave'; wind + weekday tomorrow → bus 'tom' (tomorrow's stoptrips fetched once, `busUsual` setting = Settings › Bus › "Bus I usually catch", default cmOn + walk); eve + live match → vg; home or washing out with rain due in 3 h → wx 'home' (only when there is rain or bins to say).
- Lead swap = the lead takes area `w`, the weather takes the lead's old area (least movement). `main[data-lead|data-now|data-fv]`. No "Now" tag (user: too much).
- Lead views (`#bfv` in #bus, `#wfv` in #wx). **Journey (owner picked A, 14 Dec 2026; canvas https://claude.ai/artifact/5XCEA5XC6UcsrK9xccKhA1):** `.jn` = `.jtop` (`.jl` eyebrow + big `.nfh`; `.jr` right column: `.jrt` time · route, `.jrs` lines, chips, `.nban` cancelled) + `jLine()` trip line along the bottom (`.jline`: leave home → your stop → off/next; `.on` = orange dot when it's Go). Weather lead: one-line headline (`nowFit` shrinks it to 60% before any cut), chips, and `.jhr` = next 7 hours with rain-chance bars (blue ≥50%). `nowFit()` also hides `.jr` rows from the end (too tall, or cut). The Valorant lead keeps its own match card, spread over the slot (`main[data-lead=vg] #vgb .nvc{justify-content:space-between}`); a favourite's live match opens the wide view instead, so the vg lead is mostly the evening "any live match" case (`now_moments.py vlive`).
- `areasFix()` handles no-bus (gives the slot to a neighbour that keeps every card a rectangle) and the quote-off swap; re-run when `data-st` flips.
- `GOS.flags.noNow` in glanceos.json turns the engine off.
- **Landscape only (user, 12 Dec 2026):** portrait is a simple fallback: same cards, no lead swaps (`nowApply` skips `nowLead` in portrait; bus still hides on weekend mornings). Design and check landscape first; portrait only has to not clip.
- Bins are said once: while the lead shows "bins tonight" (wx home, or bus 'tom'), `NOW.bins` keeps them out of the stack.
- Where you get off: Settings › Bus "Stop I get off at" (LS `off`). `offTT()` (transit.js) reads that stop's stoptrips once per 10 min; `offFor(b)` = {n stops (stop_sequence difference), at (arrival + today's delay), name}. Shown as "off 4:28pm" + "· 23 stops" in the Leave now tile, the third row of the bus lead timeline, and an "Off at" chip only when the timeline is hidden. Never one dot per stop.
- Wind-down tile (owner, 14 Dec 2026): in the wind moment `dockAlt()` = 'nite' and the Leave now tile (`tlNite`, `#tlv.nite`) shows when the night screen comes on (`dimOn`) and minutes to go; a tap runs `niteNow()` (same as Pocket's Night screen switch). Late buses don't matter then.
- Valorant card fits (14 Dec 2026): `vgMenuGap()` ends the map strip 8 px before the ≡ menu and sizes the menu to the strip's height (`.vgm.fit`, 44 pt hit area via ::after); `vgNames()` shortens long team names (filler words, then a break across the two lines) and swaps the veto line to picks + decider when it won't fit. Both run from `vgFit()`. Test moments `vwide` (favourite live, wide view with player rows) and `vlong`/`vlongw` (longest names).
- Next hours tile (`tlHours`): am/pm only on the first label and where it changes ("7pm 8 9 10"; four full labels overflowed).
- Dock fill-in (1B): `dockAlt()` (home.js). Bus lead leave/alert → Leave now tile becomes "Coming home" (`tlHome`, temp + rain at `awayEnd`); weather lead → Rain tile becomes "Next hours" (`tlHours`). Tiles get `.alt`; `nowDraw` clears TL cache on change. Stocks stays.
- Away + home days (2B): `awayNow()` (media.js) = weekdays cmOff → `awayEnd` (default 16:30), LS `away` on by default; uses the night screen with `#nite.away` (sky gradient, white clock, no stars/rain/sound, no rain timer). `#nhd` "I'm home today" sets LS `homeDay`; `leaveTo` date = home days through that date. `homeDay()` turns off away, the commute layout (`dpKey`) and the wake moment.
- Night screen shows tomorrow's leave time (`#nlv`) from `nowTomorrow()` (6B).
- Pin/swipe (7A+B): hold a card 600 ms → `NOW.pin` 1 h (hold again unpins); swipe the lead >90 px → `NOW.skip` 30 min, next of `nowLeads()` takes over. `.ntst` toast 2.4 s. Landscape only.
- Public holidays (12 Dec 2026): `nzHolidays(y)`/`isHoliday(ds)` in core.js (NZ national, Mondayised, Easter computed, Matariki table to 2038, Auckland Anniversary = Monday nearest 29 Jan). A holiday is a home day (`homeDay()`), and `nowTomorrow()` skips holidays and leave days. Extend `MATARIKI` before 2039.
- Weather skies and conditions (20 Dec 2026, owner picked A): `SKYD/SKYN` brand blues, no warm ground; `skyFor(k,day)` adds sunset gold in the last hour before sunset; `windy(c)` (30 km/h or gusts 50) labels "Windy" and shows gusts; `kindNow(c,minutely)` turns a light-shower/drizzle code with nothing falling and <0.2 mm due in the hour into sun/part/cloud by cloud cover. `WXCUR='{...}'` in now_moments.py overrides the mocked current weather.
- Weather location: `WXL()` (sky.js) = Settings › Widgets "Weather for" (LS `wxPlace/wxLat/wxLon/wxName`, looked up with Open-Meteo geocoding, NZ only) → else the home stop's area (stopPos rounded to 2 dp) → else central Auckland. Sun times use it too.
- Silas (PC, `C:\Silas\info.py`) reads glanceos.json (stop, routes, walk; 1 h cache, read-only, config.json fallback, `bus.glanceos_sync:false` turns it off). Backup `info.before-glanceos.py`. "Add this (song) to my playlist" → current track into "Harry's songs" (`music.add_current_to_playlist`, skips duplicates; `spotify.add_playlist` in config.json changes it; "add this to <playlist name>" works for any of your playlists). Needed new scopes playlist-modify-*: Spotify asks to Agree once. Backups `*.before-playlist.py`.

## Open items (Dec 2026)
- Valorant simplified 11 Dec 2026: menu sheet = 4 rows (`vnHome`, `vgJump`: Live opens the wide view, others jump the card and hold it 2 min via `VG.hold`; Favourite with none set opens Settings › Valorant); team/event/match screens removed and taps on team names do nothing; menu rows show the clean local logos (`nvLogo`). Live cadence: Action 60 s, iPad 30 s (`vNext`).
- Icons + weather rework shipped 11 Dec 2026: GlanceOS weather icons (`ICONS` in js/sky.js, gradients `h*` in index.html defs: logo sun disc+halo, one cloud path, solid #3b82d6 rain streaks (user picked B), orange only for thunder, static); weather card pages `PG` now/hours/days use `.w2*` classes (Now = temp left in Inter Display Medium 500, letter-spacing -.01em, proportional digits (user chose B, wants room between characters), icon right, `wxNext()` pill; Hours = Now + 4 with a line, scale at least 6° so small changes stay calm; Days = Today + 4 on one scale; generous cq padding: user says space is the priority); no page dots; `#wx` vertical gradient. Settings icon tiles recoloured to the palette (vertical). Icons (12 Dec 2026): the user chose to keep the dashboard's own glyphs as designed and put them in the design system's **Assets › Icons** library with the Settings glyphs and the weather set (52 SVGs, README in the group). New GlanceOS bus (filled, front view: windscreen, sign, lamps, wheels) in `TI.bus` and the Settings tile (`svg.fl`); music note (`SPI.note`) redrawn (its stems were filled shapes). New icons: add them to that library too.
- Wordmark shipped 11 Dec 2026: start-up sunrise (`#boot`, 1.6–3.2 s, skipped at night), Settings card, clock tile (replaces the updated time; time/warning return on problems), night screen. User rejected the Horizon icon as the Settings button. `--sun` is the sky engine's 0–1 glow number; brand sun colour is `--sun-300`.
- Cycle 1 Foundations shipped 11 Dec 2026: file split, tokens.css, sw.js, glanceos.json, heartbeat + System section, Leave now looks 2 h ahead.
- Colour tokens (12 Dec 2026): the Apple system colours in glance.css are now tokens in tools/glanceos-tokens.json (`--status-ok/-warn/-bad/-info/-caution` (+ `-light` for light tiles) and `--gray-100…900`, same values, no visual change). Never type a status or neutral colour by hand: use the token. Illustration palettes (weather scenes, icon gradients, team colours, SVG attributes, where `var()` can't work) stay literal on purpose.
- Transport news: Atom feeds (Stuff) now parsed; watch the `transport:` log lines.
- Team logos (12 Dec 2026): the loop reads logos for **every** match the page can show (no cap; usually 0-3 pages a run) plus up to 8 favourite-list matches; teams VLR has no logo for go in `nl` and are rechecked after 12 h, also via their VLR team page (`tp`, 3 a run); the run logs `logos: still missing …`. On the page a logo that fails to load falls back to the cleaned copy (`lc`, data branch), then the initials badge (`data-n` on the img; handler in core.js).
- Spotify tall card (12 Dec 2026, Apple Music style, tall only): when the stack is ≥230 px tall the music card centres the cover (`.spart`), title (Inter Display, one line) and artist under it, the progress line between shuffle and repeat, times below (`#spe #spx`, written by `spTick` only when visible); logo top left, device top right. Background `.spbl` = Spotify's 64 px cover (`art64`) blurred once under a vertical shade (repaints only on song change). The short one-row card is unchanged.
- Rain sounds (14 Dec 2026): `outside` (main; `scripts/rain-outside.py`, design + research in `docs/rain-outside.md`: glass + frame leak + curtains, drops on the glass, window to the left, bedroom reflections, sudden rises ≤2 dB, 132 s loop), `muffled`, `roof`, `steady` (`scripts/rain-sounds.py`). `data/rain-window.m4a` is the source recording, no longer offered.
- Sounds (Cycle 3, 12 Dec 2026): four only. `sfx(kind)` (media.js) makes Leave (F4→A4), Heads-up (A4→F4) and Done (one C5 tick) with Web Audio triangle notes through a 1.5 kHz low-pass, at the day volume (`sndVol`, `SNDV`), sharing the rain's AudioContext (suspended again after). Never in quiet hours (`quietNow()` = night screen hours or the night screen up). Visual twin `sfxNote()` (`.gtst`). Triggers: `nowSounds()` in now.js (Leave once per bus at 1-2 min before the walk, wake moment, not on home days; Heads-up once per cancelled bus in wake/sun); Done in `rmHandle`. Settings › Sounds: `sndLeave` and `sndHead` off by default, `sndDone` on; `sndNight` = night ceiling for the rain (defaults to the rain's own volume, so nothing changed until set). `tests/tools/sounds.py` must print `sounds ok`. Status chip dropped by the user (12 Dec 2026).
- Tall washing and network-watch cards switch at the same point as music/video (`@container tmo (min-height:230px)`); the washing card used to need 280 px, so on a 230-280 px stack its hours bar and chips were missing (user, 13 Dec 2026).
- Tall stack cards (YouTube and Spotify) use the named container `@container tmo (min-height:230px)` (`#tmo{container-name:tmo}`): the inner `.stc` is itself a size container, so unnamed queries measured different boxes for the card and its children. Tall YouTube (12 Dec 2026): channel left and "New" right on top, thumbnail centred with the next two stacked behind it peeking above (no tilt), title (Inter Display, 2 lines), when, dots, all centred.
- Data freshness: page fetches `DATA+'x.json?t=<bucket>'` (raw.githubusercontent max-age 300). Valorant change check uses the ETag or the file's first 48 chars (its `updated` time).
- Stop out of the public file (done 12 Dec 2026): `GOS.stop` default is empty; with no stop the bus card and Leave now say "Add your stop". Tests use the fake stop 1234 "Test Street". The old stop is still in git history (user offered a history rewrite).

## Valorant overhaul (15 Dec 2026, owner picked B + A)
- No ≡ menu (`#vgm` hidden, `vgMenuBtn`/`vgMenuGap` are no-ops; the sheet code `#vgs`/nav* is unreachable but kept). The map strip runs the full width.
- Pages: tap = next page, swipe sideways = next/previous (`VG.sw`; a page swipe never puts the Now lead away while the card has 2+ pages). Tap on a live match (`data-lid`) or a result with maps (`data-rid`) still opens the wide view (`TK`); a favourite's live match opens it by itself. Named dots `vgDots()`/`VGL`: this page's name left, next page's right (`#vgd.nm`).
- Countdown `nvNext` (`.nvnx2`): tournament on top (`evFull`), countdown centred with the day under it (`.nvwhen`), stage + Bo, then head to head or "First time these two meet" (only when `fz`: the match page was read and listed no meeting). Under an hour min:sec (`vgSec` every second, only while on screen) and an orange start time; more than 48 h out the date leads (`.nvday`).
- Your team `nvFav` one team = poster (`.nvpost2`: `.nvpl` logo bleeding from the left inside a clipping layer so `vgFit` doesn't shrink the text, `.nvpc` eyebrow, name, rank · W–L, then Live/Next/Last/Best map/Form rows). Several teams: open rows with a team-colour bar.
- Settings › Valorant switches (`.vopt`, LS, all on by default, `VO(k)`): `vcol` team colours, `vrd` round by round, `vmvp` MVP, `vh2h`, `vform`, `vrank`, `vbest`.
- Best map: the loop reads each shown team's VLR stats page (`fetchTeamMaps`, 2 a run, once a day per team) into `teams[n].mp` [{n,w,l,w9,l9}] (all time + last 90 days from match rows); `nvBest()` prefers 90 days with 3+ maps, else all time with 10+. Log line `team maps <team> | …`.
- Result page (`vgOthers`): your team's result leads only for 24 h after it ended, then the newest result (ISS-031).
- Tests: `vpages.py` (every page at 1188×863, tap → wide view, swipe, favourite auto-wide; must print `vpages ok`; `ONLY=case`).

## Pocket removed (16 Dec 2026, owner)
- The phone app (remote.html, pocket.css, remote.js, the QR library), the iPad's ntfy.sh relay (rm*, pocketSnap, Settings pairing, the Done chime) and their tests are gone; ntfy.sh is out of the CSP. On load the iPad deletes the old pairing keys (`rmk rmt rmon rmseen`). The iPad listens to nothing from outside now. Mentions of Pocket further down this file are history.
- Rain stays a tap on the iPad (owner, 16 Dec 2026: the Shortcuts automation was not what he wanted; its 2-hour file and guide were removed). One tap anywhere unlocks sound until the page reloads, and reloads now wait (see Fit pass).

## Fixes (16 Dec 2026, evening)
- Your team page never disappears: `favData` falls back to the name typed in Settings; the last result, logo and colour are remembered on the iPad (LS `vlast`); the loop follows teams in glanceos.json `valorant.follow` ({name: VLR team path}, Sentinels = /team/2/sentinels): team page (rank, last 5) and logo every run-set, kept even with no match in the lists; `teams[n].rs[0]` is the Last row when no result is listed. No logo known: `.nvpost2.nolg` (no initials block). Test cases `favnone`, `favteam` in vpages.py.
- noCut: one-line text checks only its width (a tight line height had made it shrink "Raining" for nothing).
- Weather lead: `#wfv .jl{min-width:0}` so a long rain headline is fitted beside the icon; chips that don't fit the row are dropped whole. Rain tile: "Dry by 12:45pm" (was "Easing by").
- News frost/tint start just above the headline (`--fz` from `nwFit`).

## Fit pass (16 Dec 2026, owner: no "…" anywhere)
- `noCut(root)` (core.js): any text with an ellipsis/line clamp that overflows steps down (floor 15px / 72%; <17px text to 88%), then gets up to 3 more lines if its card (`.stc,.tl,section`) has room and the box really grows. Called from `paint()` (rAF + 600 ms), `refitAll` (`noCutAll`) and every minute on `#ft` (dock). Other fitters (nowFit, netFit, nwFit, svFit) still run first.
- News card: headline only, `nwFit()` (news.js, ResizeObserver on #nb), no clamp. YouTube: `ytFit()` hides `.yts/.ytdots`, then `.ytlong` (smaller thumbnail) and `.ytlong2` (no thumbnail) in the short card.
- Valorant countdown: `.nvnx2` tournament pinned to the card top (`#vgb .nvnx2{position:relative}`, `#vg.nvtop` also for 'n' pages).
- Non-VCT results get maps from their match page once (`md`, 3 a run) so the result map strip shows.
- Rain: `verGo()` doesn't reload while sound is unlocked (`!RS.lock`); the 4am reload skips when unlocked, no update waiting and the last reload (`rldAt`) <3 days.
- Sweep: `SWEEP=1 SIZES=w python3 now_moments.py` steps every page of every card and lists cut text (`SWEEP 0 cut`); `STRESS=1` adds 40% more words first.

## Your routes (16 Dec 2026, owner picked E "stop by stop" in AT blue; replaces the A stop flag and B trip line)
- One stack page per change (`{t:'rte',i,s}`, up to 3, from `netItems()`): `rtePage(x)` + `rteFit()` + `rteDraw()` (home.js). White card. Left `.rtel`: route shields `.rtes` (AT blue #0A7CBB), status label `.rtst` (`RTEC`: yellow #F9EA07 on navy for detour/skipped/roadworks/disruption, red #C8102E for your stop closed/cancelled, pale blue for timetable/holiday), headline `.rteh`, when `.rtew`, fact `.rtef`. Right `.rted`: SVG drawn at the box's real size: your stop at the top, where you get off (`OFF.name` / headsign / Town) at the bottom with a terminus bar, and per kind (`rteKind`): det = dashed straight stretch + solid bypass bulge with "around <place>"; skip = navy ✕ mid with the place; mine = red ✕ on your stop; cx = whole line dashed; works/dis = yellow diamond with "!" + place; tt/hol = plain line.
- ✕ = solid disc, white ring, bold rounded white ✕ (`X()`). Labels measured with a canvas (`rteLabel`): ≥15px, wrap to 2 then 3 lines (top label hangs down, bottom label stacks up), never cut.
- Fits: `rteFit` shrinks the headline (≥20 then ≥17px), hides the fact, then `.nod` (drawing steps aside) for narrow portrait stacks; ≤229 px stacks: text only; ≤125 px: labels inline with the headline. netItems no longer cuts titles with "…".
- Test `routes.py`: 10 cases (detour, detour on now, skip, mine, cx, works, dis, three, tt, hol) × 1188 / tall 330 / short 134 / tiny 115; `LONG=1` long stop names; checks nothing outside the card or drawing, no touching labels, left column never cut. Must print `routes ok`.

## Quality of life (16 Dec 2026, night; owner: "implement all")
- **Go back:** Settings › Diagnostics › "Go back to the previous version" (two taps) sets LS `glVer=prev` and opens `prev/` (a copy of release b4f40450: `prev/index.html` with `<base href="../">`, its own `prev/css` (font urls `../../fonts/`) and `prev/js`, plus `prev/js/prevbar.js`: a pill for 20 s and whenever Settings is open, tap = clear `glVer`, back to the newest). The first line of core.js sends the root page to prev/ while `glVer=prev`. Refresh prev/ before each future update with `python3 tools/build-prev.py` (default origin/main = the release now live; `prev/RELEASE` records which). Last refreshed 20 Dec 2026 (afternoon) from the release before Day off, Up next and Inbox.
- **Problem log:** `fitWatch()` (core.js) every 10 min (20 s after load; not hidden, not on the night screen): text cut by ellipsis/clamp or spilling past its card → LS `fitlog` (last 20, same line not repeated within 6 h). Diagnostics › Layout problems; `stReport()` (Copy report) starts with it and a heat line.
- `verGo()` also waits while `quietNow()` (night-screen hours).
- Tonight's rain timer survives a reload: `dmSave()` (media.js) keeps LS `nightT` {n0, end, f = play/stop choice, fz = early night screen}; restored at load only while it is still that night (inside dimOn–dimOff, or the early night still on) and under 12 h old; cleared when the night's hours end.
- `#nrt` "Tap anywhere for rain" on the night screen while `#nite.rsl` (not away).
- Route cards: tap = `.rtfull` over the card (alert header `x.t` + AT's description `x.dd`, from `busAlerts` `d`), `RT.tmo.at` +60 s, tap again closes; text steps to 15px then drops whole sentences, then the title shrinks.
- `#tclk.flv` = steady orange left edge while a favourite is live and the big live view is closed (`flvSet()`, valorant.js, from `valRender` and the wide view's open; owner 19 Dec 2026: beside the open live view it read as a stray line).
- Weather lead chips: bins, Tomorrow, then the rain line (dropped first when the row is full).
- Your team logo: `vgLogoBleed()` (from `vgFit`) copies the poster logo into `#vgpl`, a layer straight inside `#vg` (the card body `#vgb` clips at its padding), bleeding off the left and top, ending above the page names (`#vgd`) and 24px before `.nvpc`; the poster's own `.nvpl` is hidden (measuring only). Tests skip `#vgpl` for clipping.
- Test: `qol.py` must print `qol ok`.

## Fixes (19 Dec 2026)
- `sepCards` leaves light, colourless cards (the white Your routes card) alone on bright skies: deepening white "in its own hue" was a grey wash.
- Spotify tall card: device name in the times row (`.spdt`, between #spe and #spx); the top pill `.spd` is hidden in the tall card.
- Drying (`washInfo`): Thursday/Friday compare Saturday and Sunday only.
- YouTube: data/yt-channels.json takes handles or pasted channel links (`norm` in scripts/yt.mjs); edit it on GitHub to add channels. Channels: @atrioc, @AtriocClips, @Sentinels, @Ludwin (main) and @City-Moose (transit, the owner's link). Both groups page in the stack (`stItems` main + transit). The front thumbnail carries YouTube's official mark (`YTLOGO`, home.js) instead of a play badge.
- YouTube slot (20 Dec 2026, 5pm): one slot a round, two videos at 2/3 of a page each (`ytSlot()`, `YTR.rd` moved on in `step()` when the stack wraps; rotor option `len(it,base)` can set a page shorter than the base); no "ago" line (`.yts` gone), title two lines even in the short card.
- Greater Auckland pictures: the post's header image from `/wp-json/wp/v2/posts` (newsimg.mjs, after the feed loops); feed picture if refused.

## Motion (19 Dec 2026)
- Stack change `tr-stack` (rotor option in home.js): `stkCard()` (core.js, from `paint()`) gives the new `.fi` its own background from `#tmo`'s `--t1/--t2` (or `--spb`) and shows the vertical dots `.stkd` for 1.6 s. CSS `--spring: cubic-bezier(.32,.72,0,1)` (never `linear()`: not accelerated in WebKit), `stkIn`/`stkOut` 0.62 s, eco 0.4 s, reduced motion fades. Animate transform and opacity only.
- Spotify tall card: device back in the top-right pill `.spd` > `.spdn` > `i`; `spdFit()` (media.js) adds `.mq` and `--mx` for a slow side-to-side glide (`spdGlide`) when the name is too long; not in quiet hours.
- `ANIM=1 python3 now_moments.py` lists the visible forever-running animations per moment (should be none in daytime moments).
- **One mode (owner, 19 Dec 2026, noon):** Dynamic mode removed; `ECO` is always true, `body.eco` always on, the old LS `eco` is cleared. Settings › Power keeps only Rain and snow effects.
- Motion helpers (core.js): `mvOk()` (not hidden, not on the night screen, not quiet hours, not Reduce Motion); `roll(el,v)` rolls changed digits (`.rl`, `.dn` when falling); `mv(root,scope)` after any draw (paint, quiet updates, `tlSet`, `nowSet`, bus card) rolls `[data-rk]` numbers against the last value in that scope and pops `[data-pop]` once when it appears (`.pop1`); `glide(fn)` = `layoutTx`: FLIP of `#app>section` cards on the spring, contents fade back in. Marked: clock hour/minute, bus row minutes, Leave now minutes + Go, bus lead minutes + Go + cancelled, weather temperature, Valorant score (`vgMorphEl` leaves `data-rk` to mv).
- News `tr-push` (replaces tr-flip): sideways push, photo `#nwbg i.on` parallax (`pxIn`). Dock tiles changing job get `.tlchg` (rise in). `#tclk.flv` edge grows in once. Base `.fi` 0.5 s spring, weather `tr-sky` 0.7 s.
- Stack side dots `.stkd` > `.stkr`: iOS style, one per page, the current dot always mid-window (column translateY -i*12px), neighbours `.n1/.n2/.nx` shrink and fade, shown 2.4 s; YouTube has no `.ytdots`. Rolling digits are `.rl>.r0/.r1` spans (never `<i>`: unit styles made them flash red), stacked in one grid cell and clipped to their line; their reset never uses `!important` on opacity/transform (an `!important` beats an animation: from 19 to 20 Dec 2026 every roll was frozen, old and new digits on top of each other). A length change (10 → 9) rolls the whole number; `data-up` (clock) always rolls up. `motion.py` measures the digits mid-roll. Test `motion.py` must print `motion ok` (films glass_*/deal_* frames).
- Glass swap (`#tmo.gl`, Settings › Smart stack › Glass swap, LS `stkGlass` default on, `stkGlass()` in home.js): `stkCard` sets `--ss` (0.9–0.95 by height) and `.sg` for 980 ms (the dock's glass as the section background); `stkGIn/stkGOut` 0.95 s. Skipped on the first paint and for YouTube→YouTube.
- YouTube deal (`#tb.ytdeal`, set in `stkCard` when the last and next pages are videos of the same group): the front thumbnail flings up, k1/k2 step forward from `--f1..--f3` (fanned in the short card, upright in the tall one), dimming via `.ytk::after` opacity. The class stays until the next change (removing it early restarted the animations).

## Day off, Up next, Inbox (20 Dec 2026, owner: "only show when there's something to say")
- `js/stackx.js`. **Day off** (`hol`): next public holiday from `nzHolidays` (names now kept in `HOLN`/`holName`), shown only when ≤14 days away; paper card with the tear-off page (owner picked the first layout in Paper); tall adds the next days off as stops and the best leave to bridge (`holInfo().br`: ≤3 working days, ≥7 days off in all). **Up next** (`cal`): events from the bridge, shown while anything is left today or anything is on tomorrow; short = next event + day strip with the orange now line, tall = title + the rest of today as rows + tomorrow. **Inbox** (`mail`): Primary unread from the bridge, shown when ≥1; crisp look (20 Dec evening): short = unread count as the hero left (`.mlc`: official Gmail icon `GMAIL`, envelope fallback; `.mln` 99+ → `.w3`) beside the newest message (blue unread dot `.mld`, sender, time, subject on up to 2 lines via `wf2` in `wordFit`, no preview); tall = header row + newest three with previews; newest messages show subject and preview unless Settings › Smart stack › "Show subjects and previews" is off (LS `mailTxt`).
- Bridge: LS `gbu` (must match `https://script.google.com/macros/s/…/exec`) + `gbk` (≥16 chars), Settings › Smart stack › Google calendar and Gmail; `gbLoad()` every 5 min at most, never hidden / night screen / away; everything cleaned by `gbMail`/`gbCal` and escaped; data older than 90 min hides both pages. `SRC.google` in Diagnostics when set up.
- Smart: `stX()` builds the items; `stItems` puts an event starting within 15 min first (and next to the music card when Spotify plays); `stFocus()` (after `setItems` in `tmRender`) jumps once to an event within 15 min, a new email from the last 15 min, or a day off tomorrow/today (after 7am), holding it 20–30 s; `STF` remembers each moment. Rows that don't fit hide from the end (`stxFit`), long lines lose whole words (`wordFit`), never "…". Navy page dots on the paper cards.
- Card separation is recalculated 1.05 s after the stack changes to a page of another colour (`stkCard`, after the glass swap), and "colourless" now means R/G/B within 24 (HSL saturation misread near-white): white pages (Your routes, Day off, Inbox) had kept a dark page's grey wash and dark pages a white page's.

## Self-test on the iPad (20 Dec 2026, owner: "a way to test the page even on my iPad")
- `js/selftest.js` (loaded last, runs only when tapped): Settings › Diagnostics › Self-test. **Run self-test** checks in the iPad's own engine: numbers roll (measured halfway), clock rolls up, 10 → 9 as one number, pop, tile change, motion allowed, fonts, CSP blocks (`CSPV`, counted from load), errors in the last hour, text cut / spilling / letters clipped at the bottom right now, always-moving animations, heat; plus the engine line (iPadOS, Safari, size, Home Screen app). Results in LS `selftest`, shown in Diagnostics and in Copy report. **Show the motions** (and in slow motion, ¼ speed) closes Settings and plays the clock, Leave now, bus minutes, weather temperature, a pop and a stack swap once on the real cards.
- `cardBusy(c)` (core.js): layout checks (fitWatch, self-test) skip a card while it animates; a stack swap had logged "spills" that were only the swap in motion.
- Test `selftest.py` must print `selftest ok`. clip.py `TRUNC` now also reports one-line text whose letters are clipped at the bottom (Dry, Rain from 7pm and a team name were).

## Valorant data hygiene (15 Dec 2026)
- `MC()` (valorant.js, called from `MT`) cleans each match as it arrives; Pocket has `vClean()`. A finished non-VCT result keeps only finished maps that add up to the series score (scripts/valorant.mjs).
- Sun tile = sun path (`tlSun`, `.snarc .snl`).

## Valorant Bo1 (13 Dec 2026, user: LOUD vs ENVY showed "1 – 0 · LIVE")
- VLR draws no map tabs for a Bo1, so the scraper found no maps; it now falls back to the page's own `.vm-stats-game` blocks (never "all") and names the map from the veto's decider; series "need" uses `bo`.
- Page: `nvIsB1`/`nvB1`/`nvB1Card` (valorant.js). A Bo1's big number is the map's ROUNDS (map row, finished-map stats, or round lanes), sub-line "Summit · Bo1 · stage". **Live or Final comes only from VLR's lists** (in a live list = Live; in results = Final): in a Bo1 VLR's header score is the running score (user: LOUD v ENVY read 1–0 and was still live), so with no round data the header score is shown as the live score. Same in the wide view and Pocket's `pk.vg` (sa/sb = rounds, `bo:1`, `mn` map).
- Rounds while live (fixed 13 Dec 2026): the scraper used to treat a Bo1 as over once the header read 1–0 (`need`=1), so it never read the live map's rounds (log "live# -1 | rounds: 0"). A Bo1 is now over only when its map is (`mapDone`); live rounds and the round lanes come through like any Bo3/Bo5 map.
- Non-VCT results (`xr`) are light, so they carry `bo`, `vt` and the played map from the last run's `xl`/`xr`. The page also treats any header score of 13+ as a Bo1's rounds (`nvIsB1`), so a finished one reads "13 – 9 · Bo1" even with no detail.

## Network watch wording (13 Dec 2026, from the user's photo)
- AT headers like "Stops skipped: Routes 22N, 22R, 24B…" become "Stops skipped on 24B and 24R" (your routes only) + "Won't stop at Test Street"; a generic heading (Detour, Stops skipped, Disruption…) gets no tag chip (it said the same thing twice); `kd` keeps the kind for the icon. Every one of your routes in a title is an AT-blue chip. `netFit()` hides rows from the end until the list fits (the photo had the third row cut off), shrinks a long title to 80% before it gets an ellipsis, and in a short card drops the calendar badge's third line. AT's route lists are stripped from the sub line including named routes (R Link, City/Inner/Outer/Tamaki/Airport Link).

## Quality pass (13 Dec 2026)
- iPad: an end-of-file block in glance.css ("Quality pass"). **Dock tiles keep their original text sizes**: 15 px floors (`.tlh .rns .sns .hms .rnt .lvd small .lvl .skh .skc #dt .saw .lvw1`) made text spill out of the tiles on the real iPad and the bus rows overflow (user, 13 Dec 2026), so they were taken out again; don't raise dock text without checking on the device. The block still darkens muted text on light tiles (`.tl.lt --mu .68`), late text to ember-800, the Leave tile's route chip to ember, a firm shadow under the sunset countdown, brighter Valorant sub-lines/MVP strip, night-screen am/pm and hint (15 px, 50%). Touch: `#gear` 44, `#upd` 44 high, `.vgm` and `.nwgo` ≥44, `.pdis` gets an invisible bigger hit area (::after). The guard still passes on all 9 sizes.
- Pocket: tab labels 12 px with a brighter active colour; sunny/cloudy weather tiles, the hero top and the cancelled-bus hero darkened so white text passes 4.5:1; light tiles' muted text darker; route chip ember-800; sound tiles' sub-lines brighter; calendar badges 12 px with an ember-800 band for disruptions. qa.py: Pocket 0 problems.
- Not done yet from the quality bar: screenshot (visual regression) tests against approved images.

## iPad fixes (13 Dec 2026, evening)
- Night card separation (`sepCards`, sky.js): a dark card on a dark sky now goes **deeper**, never lifted to grey (the grey wash made the Valorant card hard to read at night); if the sky is too dark to go deeper the card is left alone and its shadow separates it.
- "Tomorrow, leave at" (`nowTomHtml`): headsigns shortened by `shortHead()` ("New Lynn To City Centre Via Sandringham Rd" → "City Centre", also the timeline's last stop) and `.nfs` wraps to two lines instead of cutting off.
- now_moments.py: `late` moment (Sun 9:45pm) and `HEAD=` env for the headsign.

## Cycle 6 · Proof (started 13 Dec 2026)
- **Stale state (user picked option B):** a card whose data is older than it should be fades its numbers (`.stale`, .68) and its own sub line gets "· as of 4:12pm" (`.asof`, sun-300; ember-800 on light tiles). Limits in `STALE` (core.js, minutes): weather 60, news 180, stocks 20 (market hours only), Valorant 45 (10 while a match is live), bus 10 (not in demo mode / no key). Data times from `dataAt()`: SRC.weather.ok, SRC.news.ok, LSTK, VAL.upd, BUS.at. `staleTick()` runs every minute and after a good fetch of a stale source; it redraws only cards whose state flipped (`STL`). Where: weather Now page `.w2c`, first bus row's destination, news source (`.nwlg b`), stocks status line (`.skn small`, which falls back to "As of 4:12pm" when narrow), Valorant stage line (`nvStage`, plain text). Diagnostics lists `stale: <source>`.
- **Pocket:** when the iPad's answer is >10 min old, the hero eyebrow and every section heading get "as of 4:12pm" (`.asof`) and the widgets' numbers fade (`#grid.old`).
- **Heartbeat per feed:** heartbeat.json keeps `ok` (last good pass) and `last` (last failed) per feed. One failed pass is "Missed one pass" in Diagnostics; a feed with no good pass for 60+ min is named on the island ("Valorant failing since 12:57pm"). Names in `HBN` (app.js).
- **Valorant map strip:** left as it is (user, 13 Dec 2026); its small map names are a deliberate exception in qa.py.
- Cycle 6 icons done 19 Dec 2026: the design system's Icons group has the Your routes set (at-roundel, at-roundel-detour, at-roundel-stop-closed, detour, stop-closed, calendar, calendar-badge, calendar-badge-disruption, route-stop-skipped, route-stop-closed), copied from home.js (NIC, TI.bus, X(), netCal). Left: qa.py iPad leftovers.
- Old stop in git history (19 Dec 2026): it is in 19 commits, every one of ~200 remote branches carries that history, and GitHub keeps every PR's commits in read-only refs. Rewriting main alone would not remove it; options (rewrite + delete branches + GitHub Support purge, or a fresh single-commit repo under the same name) are with the owner.

## Cycle 9 · Silas 2 (started 13 Dec 2026, PC only, C:\Silas)
- `info.py`: `Bus.next_buses()` adds the leave time (same walk as the iPad); `RouteWatch` = network watch on the PC (stoptrips for today + 7 days in 4-hour windows from 4am, 3 h if AT says 400 (`hr` kept), ~43 requests with Silas's own AT key, usual day per kind learnt in `routewatch.json` (35 days, mode of ≥2 sightings), planned/current service alerts for your routes/stop; cached 6 h, refreshed in a background thread 90 s after start and every 6 h); `Team` reads the data branch's valorant.json (live/upcoming/results + xl/xu/xr + fu/fr) for `config.valorant.team` (default Sentinels).
- `router.py`: "any changes on my routes" / detours / "network watch" → `routes.check()`; "<team> / my team" + play/next/score → next match, did/won/lost → last result; briefing adds `routes.brief()` (only when there are changes) and `team.brief()` (live or within 36 h).
- `silas.py`: quiet hours (`config.quiet_hours`, default 22:00-06:00): `speak()` and `announce()` show the bubble only, no voice, no chime.
- Backups `*.before-silas2.py`; README section "Silas 2". 14 Dec: `Team` says when a result was (`_ago`: today/yesterday/on Saturday/on 4 December, Auckland time via zoneinfo with a PC-clock fallback), sorts results by finish time and never reads a finished match as next (backup `info.before-dates.py`). Silas needs a restart to load it. Still to do: the panel's Today card (cut first).
- Silas still only reads public files and AT; nothing goes to the iPad, nothing new listens on the network.

## Short-stack and dock fits (13 Dec 2026, user's 1188×863)
- YouTube title keeps to one line when the stack is ≤150 px (`@container tmo (max-height:150px)`).
- Stocks status line (`.skn small`) drops "· 4m ago" when it would be cut; dock text sizes unchanged.

## Network watch (13 Dec 2026)
- `netCheck()` (transit.js, end): once a day after 4:30am (LS `netDay`), reads your stop's stoptrips for today + 7 days in **4-hour windows from 4am** (5 reads a day, 1.5 s apart, ~40 a run; AT answered 400 to `hour_range=8` on the real iPad; a 400 on 4 falls back to 3 h, kept in LS `netHR`). LS `netV` '2' cleared the normal days learnt the old way. net_watch.py's mock refuses ranges over 4 like AT and per route counts trips, first and last bus. Each day is compared with the learnt normal day of its kind (`netType`: wk/sa/su; public holidays compare with Sunday) by `netDiff` (≥2 trips, or first/last bus ≥10 min different). Normal days (LS `netBase`) are learnt from what it sees: first sighting sets one; three identical todays in a row that differ (LS `netHist`) replace it. Changes on following days merge into one item ("Thu 17 – Fri 18 Dec"). Stored in LS `netCh`.
- Planned alerts: `busAlerts` now also keeps service alerts for your routes/stop that **start within 7 days** (`NWX.plan`); live ones behave as before.
- `netItems()` = soonest 4: {k 'al'|'tt', tag (Timetable/Holiday/Detour/Stop closed/Cancelled/Roadworks/Disruption), r route, ti title ("Fewer 24B buses", "24R starts later", the alert's text before ':'), x ONE short fact ("16 fewer trips", "First bus 6:30am", "Won't stop at Test Street"; user asked for a simple sub line), calendar badge parts b (weekday band, "Thu–Fri"), n ("17–18"), m month, tm start time}. netDiff gives one change per route per day.
- Look (user, 13 Dec: inspired by the Leave now tile and Auckland Transport's design language): a light card; AT yellow #f9ea07 roundel with the GlanceOS bus (navy #03192e) for timetable changes, ember roundel with detour / stop-closed / warning glyphs for disruptions; the route as an AT-blue #0a7cbb chip inside the title; a tag chip; a calendar badge (`netCal`: blue band, ember for disruptions, big day number, month or start time), nothing under 15 px. Short stack: the soonest change; tall: up to three rows. Pocket's "Your routes" uses the same parts on dark. Pocket: `pk.nt` → "Your routes" card (or "No changes coming"). The state object is `NWX` (core.js already has `NET` for the network monitor).

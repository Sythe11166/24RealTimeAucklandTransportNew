# Design decisions

Why GlanceOS looks and behaves the way it does. Newest first. Each entry: the decision, who chose it, the alternatives, and why.
Details of the build live in `CLAUDE.md`; the brand itself in the GlanceOS design system (https://claude.ai/artifact/Az9u3TZaRCYjM8mNX9J4Zc).

**Rule from 14 Dec 2026:** a major redesign needs at least **3 genuinely different mockups** and a recommendation, approved by the owner, before it's built. Minor improvements can go ahead and are listed here.

| Date | Decision | Chosen by | Alternatives considered | Why |
| --- | --- | --- | --- | --- |
| 14 Dec 2026 | Rain "Outside" is the main sound (rain beyond the window, made for sleep; see docs/rain-outside.md); it replaces the Window slot | Owner (one sound, not options; asked to ship it) | Keep Muffled as main; add a fifth sound | Muffled helped sleep but didn't sound like outside; four sounds keep both layouts tidy |
| 14 Dec 2026 | Wind-down: the Leave now tile becomes the night screen tile (time, minutes to go, tap to start) | Owner (picked from 3 options on the canvas) | Coming home tomorrow; Bed by | No new settings; late buses don't matter to the owner |
| 14 Dec 2026 | Valorant menu button matches the map strip's height when they share a row; touch area kept at 44 pt invisibly | Owner | Leave at 44 pt | Owner's request; the strip and menu read as one row |
| 14 Dec 2026 | Pocket World section adds the NZ Herald's world stories | Owner ("begin all recommendations") | Leave RNZ only (1–2 stories); BBC (240 px feed images: too low-res) | Herald stories use the article's full-size share image, like the rest of the news |
| 14 Dec 2026 | Now widgets: **A · Journey** for the bus (leave, cancelled, tomorrow) and weather leads; the Valorant lead keeps its current card, spread to the slot | Owner (picked A; Valorant as it is) | See the canvas https://claude.ai/artifact/5XCEA5XC6UcsrK9xccKhA1 | Major redesign rule: 3 mockups before building |
| 14 Dec 2026 | Next hours tile: "7pm 8 9 10" | Claude (minor) | Smaller text (owner: don't raise/lower dock text without the device); 3 hours | Keeps the text size and all four hours |
| 14 Dec 2026 | Pocket results say their day ("Sat 12", "Yesterday"); a past-start match says "Starting soon"; the forecast card only shows hours it covers | Claude (minor, under the working agreement) | Leave undated; full dates ("Sat, 12 Dec" wrapped to 3 lines in the score column) | Brief §5: a result must never read as today's when it isn't; short labels fit the 56 pt column |
| 13 Dec 2026 | Pocket 2: Today · News · VCT · Home; the iPhone's own font (SF Pro) with GlanceOS colours; Dynamic Type; doesn't repeat today's weather or bus times | Owner (tabs, font, news sections, VCT scope picked from options) | 5 tabs with Rain and iPad separate; News-first with no Today; Inter as on the iPad | Owner's brief: something for the bus that feels native on an iPhone 17; the phone already has Weather and the AT app |
| 13 Dec 2026 | Night: a dark card on a dark sky goes deeper, never lifted to grey | Claude, after the owner reported the grey Valorant card | Keep lifting (grey wash); add rims (brand says no rims) | The grey wash dimmed team colours and small text; deeper cards keep identity and give off less light at night |
| 13 Dec 2026 | "Tomorrow, leave at": headsign shortened to the destination and allowed two lines | Owner's options ("divert it down a line" or "don't read out the entire line name"): both done | Ellipsis | AT headsigns like "New Lynn To City Centre Via Sandringham Rd" don't fit; "City Centre" is what matters |
| 13 Dec 2026 | Valorant map strip stays as it is | Owner | Two-line pills without logos; current map plus dots | Owner preferred the existing strip; small map names accepted as a qa exception |
| 13 Dec 2026 | Stale data: numbers fade and "· as of 4:12pm" joins the card's own sub line (option B) | Owner (from 2 mockups) | Corner chip (option A) | Quieter, covers nothing, reads in context |
| 13 Dec 2026 | Valorant Bo1: Live/Final only from VLR's lists; rounds are the big number | Owner ("call it Live… it is still live") | Infer Final from the score | VLR's header reads 1–0 while a Bo1 is still being played |
| 13 Dec 2026 | Dock text keeps its original sizes | Owner (15 px floors overflowed on the real iPad) | 15 px minimum everywhere | Real-device fit beats a rule; don't raise dock text without checking on the device |
| 13 Dec 2026 | Network watch in Auckland Transport's visual language (yellow roundel, AT-blue route chips, calendar badges) | Owner (with AT references) | Plain list | Transit cards should feel like a transit system |
| 12 Dec 2026 | Brand "Horizon": the dock is the only liquid glass; orange means "now"; vertical sky gradients only | Owner | Other logo/brand concepts on the canvas | One coherent system; orange stays meaningful |
| 12 Dec 2026 | Landscape is the designed layout; portrait is a fallback that must not clip | Owner | Equal design effort for both | The iPad lives in landscape |
| 12 Dec 2026 | Silas stays on the PC; the iPad never sends anything to the PC | Owner (security) | Silas on the iPad | Nobody may control the PC through the dashboard |

## 15 Dec 2026 · Mockups awaiting the owner (canvas https://claude.ai/artifact/5XCEA5XC6UcsrK9xccKhA1)
- Favourite team card: refine in place (star into the eyebrow, "Last 5" W/L letters, Next + Last side by side, team-colour vertical wash, colour bar per row in multi-team). Not built yet.
- Sun tile: A sun path (recommended) / B light left / C horizon scene. Not built yet.
- Smart stack: game news (Steam), Greater Auckland, next day off, Valorant news/patch, UV. Not built yet.
- iPhone Valorant widget (Claude widget, medium + large): possible; refresh every ~5-15 min decided by iOS, countdowns tick live. Not built yet.
- Settings: no redesign recommended; targeted changes listed in the reply (wider panel at 1188 wide, shorter help text, fixed stale rain text).

## 15 Dec 2026 (evening)
- Sun tile: owner picked A (sun path). Built: arc from sunrise to sunset, sun at its place now, both times below, countdown under the big time; at night the arc waits empty with the sun under the horizon; a vertical shade under day/dawn skies keeps the labels readable.
- Settings: panel min(1040px,94vw) × min(800px,90vh); help text 15 px gray-400; 20 help paragraphs shortened (Pocket's was out of date). Native time inputs left as they are (Safari shows the iPad's own format).
- Mockups awaiting the owner (canvas): countdown states (centred, tournament on top, first meeting / rematch / soon / days away / TBD), removing the menu (A labels / B tap+swipe, recommended / C one smart page), your team without boxes (A poster / B form line / C mirrored, recommended), more Valorant settings, next day off (A calendar page recommended), Valorant news (A patch poster recommended), iPhone medium widget (live, next, final, tinted).

## 15 Dec 2026 (night) · Valorant overhaul built
- Owner picked B (no menu: tap/swipe, named dots) and A (poster team page); map strip kept and stretched full width; tap on live/result still opens the wide view; favourite matches open it by themselves. Countdown built as mocked (tournament on top, all states; the TBD-opponent state is not built: the data loop drops TBD matches).
- Smart stack additions dropped (owner).
- Card switches in Settings › Valorant (team colours, round by round, MVP, head to head, form, world rank, best map); best map from VLR team stats.
- iPhone widget "GlanceOS Valorant" (Claude widget, artifact https://claude.ai/artifact/SfByCBJAjkE9hJowzdSDjT): medium = status + tournament, logos, live map rounds with series pips, map pills with the map winner's logo and score; small = map list; large = board + maps; Lock Screen circle/rectangle/line. Favourite fixed to Sentinels in the code. Reloads every 15 min (iOS decides).

## 15 Dec 2026 (late) · Your routes = A stop flag + B trip line
- Owner rejected round 1 (route lines / LED sign / calm list) and asked for A (stop flag) and B (trip line, developed: canvas board "B · trip line, developed").
- iPad stack: B (`tripPage`, `.trip`) shows first when a detour, a skipped stop or your stop's closure is in the next 20 h; A (`netPage`, `.net2`) always follows. Pocket's "Your routes" = A (flag header + sentences, no date badges).

## 16 Dec 2026 · Fit pass (owner: "I don't want … on every widget at every state")
- One rule for the whole page (`noCut`): text is never cut with an ellipsis. It steps down a pixel at a time (floor 15px, or 72% for big text; text under 17px no lower than 88%, so dock tiles stay readable), then a line-limited text may take up to 3 more lines if its card has room. Applied on each page change, resize and once a minute for the dock.
- News card: headline only (the RSS summary line is gone); `nwFit()` sizes the headline so it always shows whole.
- YouTube short card, long title: the "2 d ago" line and dots give their room first, then the thumbnail shrinks (no stacked cards), then steps aside.
- Valorant countdown: the tournament name sits at the top of the card, level with the result page's map strip; the rest is centred below.
- Rain: no tap after an update. Self-update reloads wait for 4am while sound is unlocked; the clean-memory 4am reload waits up to 3 days.

## 16 Dec 2026 (evening) · Pocket removed; mockups out
- Owner approved removing GlanceOS Pocket after the review (relay = the only way in from outside, all-day connection, mostly duplicated by iPhone apps/widgets). The iPad no longer listens to anything.
- Rain: a tap on the iPad (owner, 16 Dec 19:27). The Shortcuts automation and its 2-hour file were removed again.
- News frost follows the headline. Your team page never disappears.
- Owner (16 Dec, 18:56): keep the weather lead and the Next hours tile as they are, fix only (weather lead: headline fitted beside the icon; Next hours: checked, fits). Their mockup boards (NextHours, WeatherLead) are parked.
- Your routes: round 3 (A Signal / B Night line / C Door diagram) was "good progress"; round 4 (canvas board Routes4) follows the transit-app convention (Transit, Citymapper, TTC, TfL Go, SEPTA): the bus's path solid in the route colour, the unserved stretch dashed, ✕ on skipped/closed stops, alarm colour only on a severity label. D Status first / E Stop by stop (vertical) / F Usual vs tonight; recommend E tall + D short. Waiting for the owner's pick.
- Your routes: owner picked E (Stop by stop), on a white card, and asked for colour variants (AT colours that work together, plus others). Board Routes5.
- Built: E in AT blue (owner, 16 Dec 19:35), with a cleaner ✕ (solid disc, white ring, bold rounded strokes) and every route state drawn (detour, skipped stop, your stop closed, cancelled, roadworks, disruption, timetable, holiday). One stack page per change. Labels measured and wrapped, never cut, never outside the drawing.
- Quality of life for the 3 days with no sessions (owner, 16 Dec 20:30, "implement all"): a two-tap "Go back to the previous version" (prev/ = release b4f40450, pill back to the newest); a self-check every 10 minutes for cut or spilling text (LS `fitlog`, last 20, shown in Diagnostics and in "Copy report" with the heat line); update reloads wait out the night-screen hours; "Tap anywhere for rain" on the night screen while sound waits for a tap after a reload; tap a route card for AT's whole text (stack holds a minute, tap closes; long text steps to 15px, then drops whole sentences); a steady orange edge on the clock tile while your team is live (no motion); the Tomorrow chip comes before the rain line in the weather lead, so the rain line is the one dropped when the row is full.
- Your team logo (owner, 16 Dec 20:48): reaches the card's own edges (bleeds off left and top), drawn in `#vgpl` inside the card, not in the padded card body.
- 19 Dec 2026: drying card weighs Saturday and Sunday only (owner: no Fridays). YouTube channels: add by hand in data/yt-channels.json on GitHub; a pasted channel link works (@name, /channel/UC…, /c/, /user/). Mockups on the canvas, awaiting a pick: Weather lead · rain today (A ribbon recommended), Smart stack · motion (A Smart Stack recommended), iPhone · stack widgets (your team, your routes, gym, Atrioc).
- 19 Dec 2026 (motion): researched Apple's widget motion (springs by duration and bounce, mostly no bounce; brief and precise; transform and opacity only). Built the Smart Stack A change with `--spring: cubic-bezier(.32,.72,0,1)` (WebKit does not accelerate `linear()` springs), 0.62 s, eco 0.4 s, reduced motion = fade. Spotify device back to the top right with a slow glide for long names. Boards added for the owner to pick: Motion plan (rows 2-6), Weather lead round 3 (Rain window recommended) and round 4 complete overhauls (A "The evening as a place" recommended).
- 19 Dec 2026 (noon): owner kept the current weather lead (rounds 3 and 4 not taken). All motion plans built into a single eco mode; Dynamic mode removed. Smart stack side dots are the stack's only page dots, one per page, grouped by widget.
- 19 Dec 2026 (afternoon): stack dots centred like iOS; glass swap built as an option (default on) using the dock's glass recipe rather than a live blur, to keep heat down; YouTube videos deal from the thumbnail stack instead of swapping the whole card.

## 20 Dec 2026 · Day off, Up next, Inbox
- Owner chose the first Day off layout in Paper; Inbox modelled on Gmail's own widget with the official Gmail icon; Up next as designed on the board. Each page appears only when it has something to say (holiday ≤14 days, anything left today or on tomorrow, ≥1 unread) and comes forward once when it matters. Google data through the owner's read-only Apps Script, never the public data branch. Network (Google Home) and NZ Post not built: no public route (board 'Smart stack · five new widgets').
- Team colours: each side keeps its own; a real clash shades the second team's own colour instead of inventing one.
- Inbox, crisp pass (20 Dec 2026 evening, owner: "looks kind of fake"): the pale header band is gone. Short card = the unread count as the hero on the left (Gmail icon over it, "unread" under it) beside the newest message: blue unread dot, sender in bold, time on the right, subject up to two lines (whole words only); no preview, as in Gmail's own widget since its Material You update. Tall = a header row (icon, Inbox, count) and the newest three with previews, hairline dividers. Ink is Gmail's (#202124 / #3c4043 / #5f6368), unread dot #1a73e8 (Apple Mail's cue); no red badge.
- YouTube (20 Dec 2026, 5pm, owner): no "4d ago · n new this week" line; the title gets the room (two lines in the short card too, bigger in both). Screen time: YouTube now has ONE slot a round like every widget, two videos back to back (the deal between them) at 2/3 of a page each, so about 1⅓ of a widget's time (1¼ with one video); the next round shows the next two (`ytSlot`, `YTR.rd`, rotor `len`). Before, each video (up to 3 main + 3 transit) was a full page, so YouTube could hold six of every nine pages. The "New" chip is 15px (it was 13).

# Known limitations

Things GlanceOS can't do, or can't be sure of, and why. Kept honest so nobody mistakes a limitation for a bug, or a mock-tested feature for a live-verified one.

## What Claude can and can't verify
- **API keys live only on the iPad** (AT, Finnhub, Spotify; never in the repo). Claude tests that logic with mocks and fixtures and can't see the live responses. Real-world proof comes from the owner's use and the iPad's Settings › Diagnostics. Example: AT's 400 on 8-hour timetable windows only showed on the real iPad.
- **Public data Claude can check live:** the data loop's files on GitHub (Valorant, news, YouTube, heartbeat) and GitHub Pages deploys.
- **Silas** is tested off the PC with stubs. His real behaviour (speech recognition, voice) is only proven by the owner's use and `silas.log`.

## Platform limits
- **GitHub Pages caches for up to 10 minutes**, so a change can take that long to reach the phone. The iPad also self-updates within 20 minutes.
- **VLR.gg is scraped**, so a layout change on their side can break Valorant data until the scraper is updated. The heartbeat names the failing feed after an hour.

## Accuracy limits
- **Forecasts** are Open-Meteo's, for a spot rounded to about 1 km.
- **Network watch learns "normal" from what it sees.** Weekends need a couple of weeks; school holidays can look like changes until Cycle 7 learns term vs holiday weekdays.
- **Valorant finish times** (`et`) exist only for matches the loop saw live; others fall back to the start time.
- **Buses:** arrival predictions are AT's. GlanceOS shows them and marks them stale after 10 minutes, but can't correct them.

## Heat
- Web pages can't read the iPad's temperature or battery. The Heat check measures the dashboard's own script work, its longest stall and forever-running animations; Safari's drawing and the screen itself aren't counted directly.
- Valorant start times can differ by up to 30 min from VLR's match page text (ISS-028); not verifiable from the build machine (vlr.gg is blocked there).
- The data loop no longer reads team map stats (cut 11 Dec), so "best map" ideas need it back for favourites only.
- iPhone widget: scores can lag 15–60 min (iOS decides reloads); the favourite team is fixed in the widget code (Sentinels); a Bo5's 4th and 5th map pills don't all fit on medium (3 shown around the live map; large lists all).
- Countdown's "opponent not decided" state isn't shown: the data loop drops TBD matches.
- Rain sound: after the iPad reloads the page (at most every 3 days at 4am, or at 4am after an update) sound needs one tap anywhere before the rain can start. iPadOS doesn't let a web page start sound by itself. The owner prefers the tap (16 Dec).
- Bo1 results show the map on the sub line, not a one-pill map strip (it would repeat the big rounds score).
- The fit rule's floor: text that still can't fit at 15px with three more lines would be cut; the long-text sweep found none apart from test-made doubled words.
- No phone app any more (Pocket removed 16 Dec): nothing from the iPad on the bus; route changes need the AT key, which stays on the iPad.
- glanceos.json `valorant.follow`: Sentinels' VLR path (/team/2/sentinels) is from memory; vlr.gg is blocked from the build machine, so the loop log is the first check.
- The previous version (prev/) is a frozen copy of a release (refreshed 19 Dec 2026 from 578073e3 with tools/build-prev.py; see prev/RELEASE): it reads the same data branch and settings, but any later data-file change it doesn't understand is its own risk. Replace it with the release before each future update.
- The problem log only sees what the page measures (Chromium-tested); iPad Safari text metrics may differ, which is the point of it: check Diagnostics › Layout problems after a day.
- The Spotify device-name glide is one looping animation while a long name is on screen (off in quiet hours). Its heat on the iPad is not measured yet: check Diagnostics › Heat check after a day of music.
- The glide scales each moving card for 0.62 s, so its rounded corners stretch slightly during the move (its contents are hidden until it lands). Motion has not been seen or heat-measured on the iPad yet.
- YouTube handles resolved by the loop (19 Dec, 2pm): @Sentinels → Sentinels, @Ludwin → Ludwin, @CityMoose was the wrong channel ("Moose"); replaced by the owner's link @City-Moose, which the loop resolves to "CityMoose".

- Desktop tests use Chromium; Safari/WebKit differences (the iPad's engine) are only seen through Settings › Diagnostics › Self-test on the iPad and screen recordings, until WebKit can be installed for the tests (ISS-064).
- The Google bridge is proven only with fake Google services and a mocked endpoint; the first real run is the owner's setup (docs/google-bridge.md). iCloud calendars are not read.
- The Gmail icon loads from Google's Workspace asset URL; if Google moves it, the Inbox card shows a plain envelope until the URL is updated.
- After a reload with no Wi-Fi: weather up to 6 h old, prices up to 4 days, and the timetable while it still has buses to come (about 2 to 3 hours). Calendar and inbox are not kept on the iPad on purpose, so they stay hidden until the connection is back.
- Smoothness is measured in desktop Chromium with the processor slowed; Safari on the iPad may differ.
- Smart features: calendar clashes need the Google bridge; choosing tomorrow's bus also needs the stop you get off at. An event's address isn't checked, only that it has one. A routine event can be called early or clashing the first two times.
- The washing timer runs from a set length, it can't hear the machine; the notes only play after a tap since the last reload.
- "Needs you" waits most of a day before it speaks, so a key that dies this morning is said tomorrow. Before that the card itself says it's unavailable.
- The bin rule is the council's general one; its exceptions have to be added by hand (`glanceos.json`).
- A new Spotify date is only known after the next sign-in; until then 9 Dec 2026 is assumed.
- The bus board (`busboard/`): AT has no per-route live feed, so it reads every bus in Auckland every 30 seconds while open. Route lines date from April 2025; a bus more than 200 m from its route's line isn't shown. The Link buses' route codes (INN, OUT, CTY, TMK) are taken from AT's route map and haven't been checked against the live feed.

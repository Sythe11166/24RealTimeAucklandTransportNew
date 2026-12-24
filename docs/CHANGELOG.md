# Change log

Every change to GlanceOS, newest first. One line per release, taken from the pull requests (the number in brackets opens the detail on GitHub). A new release adds its line here in the same change.

## 25 December 2026 · The bus board

- **New page `/busboard/`:** the isthmus frequent buses as lights on a board, live from Auckland Transport once a key is typed in, with a timetable estimate when it isn't. One coloured line and one row of lights per route, side by side on shared streets; pick a route and arrows show which way its buses are heading. The iPad dashboard is unchanged.

## 24 December 2026 · A year on its own (#214)

- **Days are counted on the calendar.** On the nights the clocks change, "tomorrow" could be the wrong day and tomorrow's times an hour out. Fixed everywhere (ISS-095).
- **Bins follow the council's holiday rule:** a day later on or after a public holiday that week. Exceptions live in `glanceos.json` (28 December 2026 is one).
- **The Tomorrow card says when the clocks change.**
- **Needs you:** one card when something only you can fix has been wrong for most of a day (a refused key, Spotify's six-month sign-in, a route that left your stop, the data loop stopped, storage full). Also in Settings › Diagnostics.
- **A full iPad no longer loses settings:** stored copies make room first. Safari is asked to keep the page's storage.
- **Data loop:** current GitHub actions, every package locked to an exact version and checksum, a time limit on each reader, no restart storms, kept switched on past GitHub's 60-day limit, a fixed machine image.
- **Checks:** one command runs them all, GitHub runs them on every pull request (also in Safari's engine), new tests for a whole year, for whether the cards tell the truth, and for private keys in the code. Planted bugs test the tests. Three picture-only tests removed.
- Design book, handbook and this log brought up to date.

## 24 December 2026

- Waking plays the unlock; smoother Settings (#213)
- Tomorrow and clash cards in white (#212)

## 23 December 2026

- Tomorrow sorted, clash spotter, washing timer (#211)
- Start-up: the page unlocks (#210)
- Team logos: a square logo with a faint rim keeps its square (Sentinels) (#209)
- Team logos: black parts that vanished on the dark cards turn white (#208)
- Stack: each widget changes in its own way, music comes forward; logos, Wi-Fi recovery, code audit (#207)

## 21 December 2026

- Focus tiles A (Quiet), motion audit, Sentinels logo centred (#206)
- Off at tile: Apple Maps navigation style (#205)
- Focus cards W-B: white card, big answer, borrowed tiles that fit (#204)
- Record white focus card ideas (#203)
- Focus cards: ideas board record, LEADSHOT screenshots (#202)

## 20 December 2026

- Weather: clean skies (A), Windy, no Rain on dry shower codes (#201)
- Weather card: diagnosis, ideas board, WXSHOT screenshots (#200)
- YouTube: one slot a round, no ago line, bigger title (#199)
- Inbox: crisper card (count hero, unread dot, no header band) (#198)
- Day off, Up next and Inbox stack pages with the Google bridge; card separation, team colour and logo fixes (#197)
- Fix frozen rolling numbers, letters clipped at the bottom; add the on-iPad self-test (#196)

## 19 December 2026

- Live edge only when the big Valorant view is closed (#195)
- Records: icons done, CityMoose resolved, history decision open (#194)
- Go back refreshed to today's release (tools/build-prev.py); full.py Valorant steps; CityMoose link (#193)
- Records: YouTube handles resolved (#192)
- YouTube: Sentinels, Ludwin, CityMoose; transit group in the stack; YouTube mark on the card (#191)
- Stack: iOS-style centred dots, glass swap, YouTube deal; rolling digits keep their colour (#190)
- All motion plans in one eco mode; Dynamic mode removed; stack dots per page (#189)
- Smart stack motion (A), Spotify device back top right with glide, records (#188)
- White route card stays white on bright skies; Spotify device name fits; drying weighs Sat/Sun only; YouTube channel links; Greater Auckland header images (#187)

## 16 December 2026

- Tonight's rain timer and early night screen survive a reload (a reload after the rain stopped had started the 2 hours again) (#186)
- Rain timer end no longer calls a removed Pocket function (error at the end of the rain); whole-night test night.py (#185)
- Quality of life: go back to the previous version, problem log in Diagnostics and the report, no update reloads at night, rain tap hint, tap a route card for AT's full text, live edge on the clock tile, Tomorrow chip first; your team logo reaches the card's edges (#184)
- Your routes: E stop by stop in AT blue for every route state; cleaner ✕; labels never cut or outside the drawing (#183)
- Rain stays a tap: remove the 2-hour Shortcut file and guide (owner) (#182)
- Remove Pocket; your team page never vanishes; weather lead and rain tile fits; news frost follows the headline; 2-hour rain file for an iPad Shortcut (#181)
- Fit pass: no cut text on any card, headline-only news, countdown tournament on top, maps for non-VCT results, rain stays unlocked (#180)

## 15 December 2026

- Valorant card: your team's result leads for a day only (old SEN v G2 kept showing) (#179)
- Your routes: stop flag card (A) and trip line card (B) on the iPad, stop-flag style in Pocket; routes.py test (#178)
- Records: Valorant overhaul, best map live-verified, iPhone widget (#177)
- Valorant overhaul: no menu (tap/swipe, named dots), full-width map strip, centred countdown with tournament and every state, poster team page, card switches, best map from VLR team stats (#176)
- Records: 15 Dec evening (sun path, settings, Valorant data audit, mockups) (#175)
- Valorant data: finished non-VCT results no longer carry half-played maps; iPad and Pocket clean every match as it arrives; vfuzz.py + pocket_fuzz.py stress tests (#174)
- Sun path tile (owner picked A) and Settings readability: wider panel, 15 px help text, shorter and up-to-date help (#173)
- Records: 15 Dec mockups and tests (#172)
- Settings: night screen rain text described the old recording (now Outside) (#171)
- YouTube: keep a channel's known videos when its feed is refused (the list drained to none) (#170)
- Heat check: name the repeating jobs (Weather, Spotify, Smart stack…) instead of 'timer' (#169)

## 14 December 2026

- Heat check in Settings › Diagnostics: work per minute, longest stall, forever animations, sound engine, 24 h log (#168)
- Rain: 'Outside' is the main sound (rain beyond the window, made for sleep) (#167)
- Wind-down night screen tile; Valorant menu, map strip and long-name fixes (#166)
- Data loop always keeps going; truncation audit; headline and short-stack YouTube fixes (#165)
- Now leads: Journey design; Valorant lead fills its slot; Herald world stories in Pocket (#164)
- Late-evening screenshot, Next hours labels, RNZ log, records (#163)
- Working agreement + project records; Pocket date and time correctness (#162)

## 13 December 2026

- Pocket 2: rebuilt for the iPhone 17; iPad night cards and tomorrow's leave card fixed (#161)
- Handbook: Cycle 9 Silas 2 (PC changes) (#160)
- Cycle 6 Proof: screenshot tests, stale labels, per-feed heartbeat (#159)
- Valorant Bo1: read the live map's rounds; finished non-VCT Bo1s keep map and Bo1 (#158)
- Fit fixes for the 1188×863 window; network watch uses AT-accepted 4-hour windows (#157)
- Dock text back to its own sizes (15 px floors overflowed on the iPad); bus rows drop pills and 'stops away' before erroring; Bo1 in VLR's live list stays Live with the running score (#156)
- Valorant Bo1: rounds as the score, Final once the map is won, scraper reads single-map pages; Your routes: plain titles, your routes only, no repeated tag, rows fit the card; handbook heading fixed (#155)
- Quality pass: readable floors (15 px), contrast fixes, 44 pt touch targets on the iPad and in Pocket; qa.py audit (#154)
- Network watch look: light AT-flavoured card (yellow mode roundel, AT-blue route chip, tag chips, calendar date badges), one-fact sub line; same in Pocket (#153)
- Tall washing card: hours bar and chips show whenever the stack is tall (same 230 px switch as music and video) (#152)
- Network watch: timetable changes and planned disruptions on your routes for the coming week (iPad stack card + Pocket) (#151)

## 12 December 2026

- iPad updates itself within ~20 min of a new version; Pocket explains an old iPad instead of loading forever; snapshot can't fail as a whole (#150)
- Pocket widgets: each its own look (sky-following weather, white tiles, dusk, warm sun, UV gauge, green/red markets) (#149)
- Pocket: today shows up faster (ask on open, catch early answers, iPad answers at once unless bus times are 5+ min old) (#148)
- GlanceOS Pocket: a glance of your day on your phone (#147)
- YouTube tall card: centred layout in the tall music card's family; named container so card and children agree (#146)
- Icons: new GlanceOS bus (dock and Settings), fixed music note; glyphs added to the design system library (#145)
- Colours: Apple system colours become brand tokens (status-* and gray-*), no visual change (#144)
- Sounds: Leave, Heads-up and Done cues with on-screen notes, day volume, night ceiling for the rain, Settings > Sounds (#143)
- Phone remote hardening: direction- and channel-bound messages, persistent replay guard, strict command checks, flood pause (#142)
- News card: stop an old .cv rule making it 10 px shorter whenever a story has no photo (often VLR news) (#141)
- Spotify tall card: Apple Music style (centred cover, blurred cover background); short card unchanged (#140)
- Spotify: a proper tall layout when the stack takes two rows (#139)
- Valorant: try the VLR team page when a match header has no team logo (#138)
- Stop out of the public settings; every shown team gets its logo, with fallbacks (#137)
- Valorant: logos for every match the page shows and for favourite-team lists (Sentinels, Shopify Rebellion were missing) (#136)
- Public holidays, weather for your suburb, news via the data loop, data on its own branch, stop kept on the iPad (#135)
- Security: CSP on both pages, vendored QR library, remote script out of the page, pinned workflow deps; xss and csp tests (#134)
- Away mode, home days, dock fill-in, night leave line, pin and swipe (#133)
- Where you get off, bins said once, landscape-first (#132)
- Washing card tall layout, YouTube really pages through videos with a bigger channel badge, favourite's result rotates with live matches (#131)
- Now engine: the card that matters leads in the big top-left space (#130)
- Valorant: full live detail (maps, rounds, players) for non-VCT live matches too (#129)
- Valorant: exact start times for matches a week or more away (from the match page, remembered) (#128)
- Valorant: read vlr's 'in 1w 0d' times correctly; teams with no logo get initials instead of the event mark (#127)

## 11 December 2026

- Valorant: simpler four-row menu with team logos, drop unused screens and scraping, faster live updates (#126)
- Weather temperature in Inter Display Medium with room between the digits (#125)
- Weather card: more space (fewer columns, more padding, calmer temperature line) (#124)
- GlanceOS weather icons, reworked weather card, Settings icons on the brand palette (#123)
- Remove the transit YouTube card; keep Atrioc and Big A (#122)
- GlanceOS wordmark and start-up screen (#121)
- GlanceOS Cycle 1 foundations + Leave now looks 2 h ahead (#120)
- Ship the GlanceOS look; fix Valorant freshness and the VLR news cover (#119)

## 10 December 2026

- Add CLAUDE.md handbook and move the Playwright check tools into tests/tools (#118)
- Transport news: log feed item counts, accept <item> with attributes (#117)
- Video stack: a second card for public transport channels (#116)
- Transport news: tighter topic match, decode numeric HTML entities in titles (#115)
- Transport news from more sources, photo stories only (#114)
- New video card: stacked deck of the latest three videos (#113)
- New video card: white YouWidget-style layout with the channel picture; also follow Big A (@AtriocClips) (#112)
- Washing: great drying is deep blue with orange accents (#111)
- Washing: back to orange for great drying, deeper and softer; other levels as before (#110)
- Favourite star centred on the label's capitals; badge star optically centred (#109)
- Favourites: team-colour splash for one team, drawn star with a logo badge, both next matches; calmer washing colours (#108)
- Leave now: bigger walking icon (#107)
- Leave now: house without a door in grey, bigger grey walker, route box centred between your stop and work (#106)
- Bins without wheels, sitting on the kerb line (#105)
- Leave now redesign, VCT/All matches, map-winner monogram, card separation from the sky, more bins (#104)

## 9 December 2026

- Phone remote: stay inside the free relay's limits (#103)
- Screen height fix settles instead of flip-flopping (#102)
- Rain end time, phone remote reconnects, launch strip re-check (#101)
- News covers and photo fix, Spotify toggle icons, hardening (#100)
- Cards float without rims; only the dock keeps the liquid-glass edge (#99)
- Bus rows and clock always fit, leave-now scheduled line restored, no boxed text shadows, date on two lines with a bolder time, layout guard (#98)
- Weather card recovers from an error page once data arrives (#97)
- Calmer motion, one schedule, designed empty states, status dot, settings tidy, one heartbeat, Glance phone remote (#96)
- Leave now: evenly spaced journey line; Spotify card: compact, straight line; Spotify icon from spotify.com (#95)
- Fix bus card: restore the live icon, full card when it fills the stack slot; longer video window (#94)
- Spotify: one fixed Redirect URI form and a Copy button (#93)
- Smart stack, Leave now redesign, Your teams page (#92)
- News photos: log VLR picture candidates with sizes, also read lazy-loaded images (#91)
- News photos: Greater Auckland from its feed, VLR picks a real picture; dashboard named Glance (#90)
- Tidy: remove unused code (#89)
- Map strip: live dot only, logos held in their slot; news: no subject pill or top shade; rain tile for distance; layered sky tile (#88)
- Valorant map strip: logo matches text height, spaced scores, live map raised again, Bo5 names fit (#87)
- Valorant: winner logos in the map strip, logos fit their box, colour lift instead of glow (#86)
- Valorant: transparent, larger team logos and a scoreboard-style countdown (#85)
- Valorant: user's VCT mark (white) between the scores (#84)
- Valorant: sharp SF Pro Display for scorelines instead of the rounded face (#83)
- Valorant: open layout, map capsule, race-to-13 rounds, VCT logo between scores (#82)

## 8 December 2026

- Rain remote: home screen icon (#81)
- Valorant result card: more room (#80)
- Valorant: score box fills the card until round data arrives (#79)
- Valorant redesign: live, next match, result, wide live view and post-match summary (#78)
- Slimmer dock; Leave now text shrinks to fit instead of cutting off (#77)
- Dock is back with colourful tiles inside; real sky for sunrise/sunset; stock line built on the iPad (#76)
- Replace the island with big tiles; remove notifications (#75)
- News card: photo and frost reach the rounded corners on every iPad (#74)
- News card polish: pre-drawn frost to every edge, brightness-aware tint, solid label pills, VLR article photos, patch-notes photo, team-logo art, quote removed (#73)
- News card: merged with the quote, Apollo-style photo and frosted blur, moderate text, Read more; quote as a page (#72)
- News card redesign: story photo with soft blur, big headline, source and time, colour pills, Read button; photos collected by the Action (#71)

## 7 December 2026

- Phone remote for the rain sound (encrypted, via ntfy.sh); Muffled set as the main rain (#70)
- Three new rain sounds (muffled, tin roof, steady) engineered for a shared flat, with a picker (#69)
- Fix clipped disruption circle and pills in the compact bus card (#68)
- Night screen fills the Home Screen app; rain play, pause and restart controls (#67)
- Bus rows: destination under route, stops away under minutes, disruption circle; Reddit via RSS; Tomorrow card without dots and bigger; island: no alerts pill, matching stock lines, new quote icon (#66)
- Island notifications, bus redesign, news themes, new Settings, Tonight → Tomorrow card (#65)
- Bus: AT-style live times from small per-trip requests, countdown, stops away, grey compact card; lighter refreshing; sun-position sky
- Rain sound: seamless 66 s loop from the CC0 recordings, encoder padding trimmed; remove the one-off fetch
- Add CC0 rain recordings (Ylmir, OpenGameArt) for processing
- One-off workflow: fetch the CC0 rain recording (Ylmir, OpenGameArt)
- Widgets: alerts, commute weather, connection dot, your teams, transit and patch news, rain sound, widget settings

## 6 December 2026

- Night screen: denser, cooler-running rain with 2-hour fade and a rain setting
- Night screen: calmer bedside-clock layout
- Valorant menu: colour backgrounds on stats and team pages, readable home previews
- Valorant menu: flat backgrounds, team-colour top players, region-coloured event
- Valorant menu: readable More stats, real icons, cohesive nav and colours
- Valorant result page: live-page layout, live background, tap to expand
- Valorant results: open the post-match view first, with More stats
- Valorant menu lists: bring back the original match rows
- Valorant Results screen: show each result's map-by-map scores again
- Valorant menu: proper navigation inside the card
- Fill the bottom strip on the Home Screen app (WebKit bug workaround)
- Valorant: full match stats, team pages, event pages, this week, standings, top players
- test output [skip ci]
- WIP: Valorant screens (match stats, team, event, week, standings, top players)
- WIP: Valorant hub data (team, event, standings, full stats)
- Fix Home Screen layout and the Valorant menu button
- Eco by default, Valorant live focus and menu, combined bracket, Home Screen fill

## 2 December 2026

- Remove Silas from the iPad dashboard

## 1 December 2026

- Rename the assistant from Asda to Silas
- Security: encrypted PC link, safe links, stricter Asda link opening
- Asda on the iPad: use a calm male voice
- Add Asda voice assistant to the dashboard

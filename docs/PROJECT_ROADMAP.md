# Project roadmap

The detailed plan lives in the Claude Doc **"GlanceOS: what ships next"** (https://claude.ai/artifact/41eYeNfT3wLMSABJkQV72N). This file tracks status so any session can see where things are; the Doc has the full cycle cards (goal, ships, done when, cut first).

| Cycle | Window | Status | Done | Left |
| --- | --- | --- | --- | --- |
| 1–5 + extras | to 13 Dec 2026 | Shipped | Foundations, Now engine, Silas and sound, Pocket 1, network watch, quality pass, self-update, Bo1 | |
| 6 · Proof | 14–20 Dec | In progress | Screenshot tests (`shots.py`), stale labels (option B), per-feed heartbeat, Pocket stale labels | Design-system icons (detour, stop closed, calendar badge, AT roundel); `qa.py ipad` leftovers; Now widget redesign (mockups out 14 Dec). Valorant map strip redesign dropped (owner) |
| Pocket 2 (unplanned, owner's brief) | 13–14 Dec | Removed 16 Dec (owner) | Phone app and relay retired; rain via an iPad Shortcut | — |
| 7 · Network | 4–15 Jan 2027 | Not started | | Network pulse, your bus live, one transit look (mockups first), school-term normal days |
| 8 · Pocket 2 | 18–29 Jan | Cancelled (Pocket removed 16 Dec) | Opens offline (cached news, VCT, forecast) | Lock-screen alerts via the ntfy app (decision needed: full text or private mode), notes to the iPad |
| 9 · Silas 2 | 1–12 Feb | Mostly done early (13 Dec) | Next bus with leave time, route changes, team, briefing, quiet hours, Kiwi "roots" | Panel Today card (cut first). Result dates done 14 Dec |
| 10 · Home and routine | 15–26 Feb | Started | Shortcuts for brightness and Night Shift (owner set up, 13 Dec) | Gym days, payday checklist, per-day bedtime; Guided Access walkthrough. Charger timer dropped (owner) |

## Decisions waiting on the owner
- Gym days and times; payday date and rhythm.
- Rewrite the old stop out of git history, or leave it (ISS-011).
| Your routes redesign (16 Dec) | — | Shipped: E in AT blue | Next hours and weather lead stay, fixed only (owner) | Owner's feedback on the iPad |
- 21 Dec 2026 (9:30pm): Focus tiles A · Quiet shipped (owner pick after widget research), motion audit of the new tiles and dock, Sentinels logo fix. Next: the owner's tile-by-tile tweaks; ISS-072 long stop names.
- 23 Dec 2026: in-widget animations, music coming forward, team logos (team page and news), Wi-Fi recovery, full code audit. Next: how it feels on the real iPad (Self-test › Show the motions); ISS-072.

- 23 Dec 2026: start-up rebuilt (the page unlocks). Smart features: proposals with the owner, nothing built.
- 23 Dec 2026 (night): Tomorrow sorted, clash spotter and washing timer shipped. Not built from the list: bus memory, a stack that learns, inbox sorting, commute recap.
- 24 Dec 2026: a year on its own (audit, year test, Needs you, holiday bins, data loop hardening, one test command). Waiting on the owner: Settings A, B or C; softer white cards at night; which new cards.

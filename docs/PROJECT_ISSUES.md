# Project issues

The running list of defects, risks and open questions across GlanceOS (iPad), Pocket (phone), Silas (PC) and the data loop.
Started 14 Dec 2026 under the working agreement (`docs/working-agreement.md`). Earlier fixes are recorded in `CLAUDE.md`.

**Types:** Defect = confirmed wrong behaviour, with evidence. Risk = could go wrong; not seen yet. Hypothesis = suspected, needs evidence. Limitation = by design or outside our control (see `KNOWN_LIMITATIONS.md`).
**Status:** Open · Fixed (date, how verified) · Won't fix (why).

| ID | Area | Type | Summary | Evidence | Status |
| --- | --- | --- | --- | --- | --- |
| ISS-001 | Pocket · VCT | Defect | Favourite team's last result showed "Won 2–1" with no date, so a match from days ago read as today's | Code: `teamCard()` had no day for `last`; brief §5 rule "yesterday must not show as today's latest" | Fixed 14 Dec: day shown ("Won · Yesterday"); `pocket_logic.py` |
| ISS-002 | Pocket · VCT | Defect | Results sorted by start time, not finish time | `teamMatch()` sorted by `ts`; VLR gives `et` for finished matches the loop saw | Fixed 14 Dec: sort by `et` then `ts`; test "finish time beats start time" |
| ISS-003 | Pocket · all | Defect | Days and clock times used the phone's own time zone, not Auckland's | Test in a UTC browser printed a 10am NZ match as "9pm" | Fixed 14 Dec: `nz()`, `nzKey()`, `nzAt()`, Open-Meteo `timeformat=unixtime`; `pocket_logic.py` runs in UTC |
| ISS-004 | Pocket · Today | Defect | Forecast card could show hours from another day as "the next few hours" when the forecast didn't cover now (old cache or gap) | Screenshot test: Saturday 10am showed Monday 12am–4am | Fixed 14 Dec: card only shows a forecast that covers its hours, else "Updating the forecast…" (refetch at most once a minute); test "old forecast" |
| ISS-005 | Pocket · VCT | Defect | A match past its start time but not yet live showed as upcoming with a time already passed | Code: upcoming filter kept matches up to 1 h past start | Fixed 14 Dec: "Starting soon" / "Soon"; finished ids never count as upcoming. iPad already correct (`nvCdHtml` shows "Starting", `vgOthers` drops finished ids) |
| ISS-006 | Silas · VCT | Defect (same root cause as ISS-001) | "How did Sentinels go?" answers without saying when the match was | `C:\Silas\info.py` `Team.answer('last')` has no day | Open: needs a PC session and a Silas restart |
| ISS-007 | Data · news | Hypothesis | RNZ World feed gave 1 story on 13 Dec (others ~12) | `newsimg.json` counts by category | Open: per-feed logging added 13 Dec (`rnz feed …` lines); check the next loop log |
| ISS-008 | iPad · VCT | Risk (low) | Results ordering mixes end time (`et`, only for matches the loop saw live) with start time | `vgOthers` sorts by `et||ts` | Open: harmless unless two matches finish within one match length of each other; watch |
| ISS-009 | iPad · night | Risk | Night card separation change (13 Dec) isn't in the screenshot set | `shots.py` iPad list has no late-evening moment | Open: add `late` to `shots.py` |
| ISS-010 | iPad · network watch | Limitation | Weekend timetables need a couple of weeks of sightings before they're compared | Learnt normal days need ≥2 identical sightings | By design (see KNOWN_LIMITATIONS) |
| ISS-011 | Repo | Open question | The old stop number is still in git history | Removed from `glanceos.json` 12 Dec; history not rewritten | Waiting on the owner's decision |
| ISS-012 | iPad · quality | Open | `qa.py ipad` leftovers: mostly sampling noise on light tiles; Valorant map pills small on purpose (owner chose to keep them, 13 Dec) | `qa.json` | Open; map pills = accepted exception |

# Open questions and outside values

Two lists so nothing is parked and forgotten. `python3 tools/open.py` prints what is past its date. A line leaves only when it is answered (say how) or the owner says to drop it.

## Open questions
| Check by | Question | How to settle it |
| --- | --- | --- |
| 2027-01-02 | Is the night rain visible and calm on the real iPad, in drizzle, at his brightness? (ISS-110) | Ask him once, after a wet night |
| 2027-01-04 | Does YouTube still refuse its feeds every evening? Did the videos card stay useful? (ISS-120) | Loop logs, `feed 503` between 04:00 and 08:00 UTC |
| 2027-01-04 | Has the Spotify card left by itself since 31 Dec? If it sticks again, what does Diagnostics › Spotify say? (ISS-114) | Ask him; the line names the reason |
| 2027-01-04 | Can he read the night screen from bed at his brightness? | Ask him |
| 2027-01-05 | Does the night rain keep the iPad cool? | His Diagnostics › Heat check line "Night rain" and frames a second |
| 2027-01-10 | Does Settle sound like rain in the cube shelf, and better than Outside? | He picks after a few nights |
| 2027-01-18 | Is transport news still nearly empty after the holidays? (2 stories on 31 Dec) | `newsimg.json` `tr` count; if under 5, look for another source |
| 2027-01-16 | Sentinels v Shopify Rebellion Black: did it start at the time shown (12pm Sat)? | The first real proof of the start-time fix |
| 2027-01-31 | Did the bin rule hold for the new year weeks? | Council's page for his street |
| 2027-02-05 | Does Spotify's six-month date start on 9 Dec 2026? | Only an estimate until the next sign-in |
| 2027-12-01 | Council bin exceptions for Christmas 2027 | Council's page → glanceos.json |

## Outside values: what we take them to mean, and what that was compared with
| Value | Taken as | Compared with | When |
| --- | --- | --- | --- |
| VLR `data-utc-ts` | New York's clock | Riot, Liquipedia, VLR's own text, Pacific organisers | 30 Dec 2026 |
| VLR countdown ("4d 3h") | Rough, up to an hour out | The exact stamp | 30 Dec 2026 |
| Open-Meteo weather code | Not trusted alone: `kindNow` checks rain, cloud and wind | WeatherWatch, one day | 20 Dec 2026 |
| Open-Meteo quarter-hour rain (mm) | Millimetres in that quarter | **never** | |
| AT stop times and delay | Seconds; delay added to the timetable | **never** (his daily use) | |
| AT `occupancy_status` 0–6 | GTFS order, empty to not taking passengers | **never** | |
| AT `hour_range` | 4 hours at most | The real iPad (400 at 8) | 13 Dec 2026 |
| Finnhub price and previous close | US dollars, latest trade | **never** | |
| Spotify `is_playing` | Not trusted alone: `progress_ms` has to move | Our mocks only; **never** a sleeping PC | |
| US market closures | Computed (`nyseShut`) | NYSE's calendar, 2026 to 2028 | 31 Dec 2026 |
| Public holidays and Matariki | Computed; table to 2038 | Government dates | 12 Dec 2026 |
| Bins after a holiday | One day later that week | Auckland Council's rule | 24 Dec 2026 |

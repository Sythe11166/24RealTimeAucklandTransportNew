# Settle: a rain sound for one bedroom and one shelf (31 Dec 2026)

Owner's brief: approach it as Apple would, with their project stages and principles, for an iPad that stands in a cube storage shelf.

## 1. Brief: what is it for?
Falling asleep, in a small room, beside a light sleeper. Not "nice rain". Two facts changed the brief:
- **Less is better once you're asleep.** Steady pink noise at 50 dB all night cost 25 adults about 19 minutes of REM sleep (Basner, *Sleep*, Feb 2026); another 2026 study found it helps when there is traffic to cover. So the sound's job is the first hour. It should leave.
- **All four earlier sounds came from one 66-second recording.** Filtering it a fifth time would give a fifth version of the same thing.

## 2. The device and the place
The air in a 33 × 33 × 38 cm cube was simulated with and without the shelf (`scripts/rain-shelf.py`), iPad 4, 9 and 15 cm back from the front. Its speakers are in the short edges, so they fire straight at the shelf's sides.

| Hz | 125 | 160 | 200 | 250 | 315 | 400 | 500 | 800 | 1250 | 2000 | 3150 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Shelf adds, dB (average) | +13 | +14 | +2 | −9 | −7 | +1 | +7 | +3 | +5 | +7 | +6 |

- It booms round 150 Hz and hollows out round 285 Hz. Settle has nothing below 150 Hz, takes 6 dB out there, and puts 3 dB back at 285 Hz (only 3: the hollow moves with the iPad).
- The shelf mixes left and right, so nothing depends on stereo placement. "Outside" puts a window to your left and bakes in a bedroom; in a cube those cues are smeared, and your real bedroom adds its own room anyway. Settle has neither.
- **Soft lining on the cube's back and sides removed nearly all of it** in the simulation (within about 3 dB everywhere). Keep it off the iPad itself so it can cool.
- A first model of the shelf said +35 dB, which is impossible; it was thrown away. The simulation is of a plain cube with nothing else in it; the size is assumed.

## 3. Candidates
Each made from drops: a random shower of tiny impacts, every surface with its own ring (`scripts/rain-settle.py`). Judged on what the ear uses to tell textures apart (`scripts/rain-texture.py`): how uneven the loudness is in each band, its skew, and how neighbouring bands move together.

| | Real rain | Plain hiss | Settle | Leaves | Distant | Outside | Muffled |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Unevenness | .158 | .139 | **.155** | .189 | .146 | .153 | .157 |
| Skew | +.09 | −.15 | **+.06** | +.29 | −.07 | +.14 | +.11 |
| Neighbours together | .08 | .00 | **.14** | .27 | .06 | .13 | .12 |
| Biggest sudden rise, dB (limit 3) | | | **1.8** | 3.1 | 2.0 | 2.5 | 5.3 |

- **Distant**: turned down. Closest to hiss; nothing says rain.
- **Leaves**: turned down for sleep. The most alive, but over the limit for sudden rises.
- **Settle**: closest to real rain on these measures, and the calmest.

## 4. The design
- **Two loops, 71 and 59 seconds.** Together nothing repeats for 70 minutes, in the same memory as one 132-second file. (Apple's audio guidance: vary sounds people could hear as repetitive.)
- **It draws back.** Near drops hold 10 minutes, then thin out, and are gone by 100 minutes. The far rain holds 15 minutes and is 6 dB down by 90. The sleep timer still ends it. Restart brings it all back.
- No thunder, gutters, birds or cars. Nothing you could learn and wait for.

## 5. Status
Built, measured, in Settings › Night screen › Settle. **Nobody has heard it.** Claude can't listen; measures can say it isn't hiss and won't startle, not that it is beautiful. Outside stays the default until the owner has lived with Settle for a week.

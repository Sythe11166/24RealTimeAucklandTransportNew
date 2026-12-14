# "Outside": rain beyond the window (design notes, 14 Dec 2026)

Owner's brief: one sound, not options. Muffled has helped him sleep, but it doesn't sound like it's coming from outside.
Falling asleep is the main purpose. **Status: shipped 14 Dec 2026 at the owner's request ("replace the current one playing").** It took the Window slot (the unprocessed recording kept for comparison); Muffled, Tin roof and Steady stay. `rst_v` '2' switches everyone to Outside once. Renderer: `scripts/rain-outside.py`.

## Why Muffled sounds "inside"
Muffled = the close recording, low-passed at 1 kHz (12 dB/octave), a small-room reverb at 18%, softening and swells.
A low-pass on a close recording sounds like rain heard through a blanket: there are no cues that tell the brain where the
sound comes from, and it falls 6 dB per octave, darker than anything a window produces.

## What makes sleep easier (applied as rules)
1. **Emergence, not loudness, wakes people**: arousals depend on how far events rise above the background, not on their peak
   level. Rule: no sudden rise over 3 dB (125 ms windows against the last 4 s); stricter than every current sound.
2. **Nothing that carries information**: a sleeping brain still checks sounds for danger; steady rain reads as non-threatening.
   Rule: no thunder, cars on the wet road, rhythmic gutter drips or one-off events that could be learnt on a loop.
3. **A soft, pink-ish tilt**: some evidence that pink noise supports deep sleep; the owner already likes a soft sound.
   Rule: between pink and Muffled (about -4 dB per octave, 250 Hz–4 kHz).
4. **Slow, shallow change**: gusts of ±1.6 dB with periods of 12–66 s, so it feels natural without anything sudden.
5. **Natural sound**: nature sounds are linked to an outward focus of attention and a parasympathetic (rest) shift.
6. **Volume**: about 50 dB or less at the bed is the common guidance for sleep machines. That's set on the device, not in the file.
7. **Flatmate**: nothing below 130 Hz (walls pass bass), the same as the other sounds.

## What makes it sound like outside (applied)
- **The window, not a low-pass**: single 4 mm glass. Mass-law rise (about 20 dB at 125 Hz to 33 dB at 2 kHz), a coincidence dip
  near 3.1 kHz (12500 ÷ 4 mm), and a small frame leak (aluminium sliders) that keeps a faint airy hiss. That leak is why rain
  through a real window still sounds like rain out there.
- **Curtains and a furnished room** take the treble down further (about 5 dB per octave above 800 Hz, up to 16 dB).
- **Drops on the glass**: the one sound that is right at the window. Short impacts (0.08–0.25 ms) ringing the pane, a gentle
  patter that follows the gusts; they radiate straight into the room, so they skip the glass's insulation.
- **A place**: the window is a little to your left, about 2.7 m away (the far ear hears it 0.27 ms later and duller), then
  the bedroom's own reflections (image sources) and a short tail that darkens as it fades (RT60 0.38 s).
- **Width and distance**: the outdoor rain is two independent channels plus a "far rain" spectral clone that never repeats.
- 132 s seamless loop (two passes of the 66 s source, each different); about 46 MB decoded on the iPad (Muffled is 23 MB).

## Verification (objective; I can't listen)
| | Muffled | Outside |
| --- | --- | --- |
| Tone, 250 Hz–4 kHz | -6.1 dB/oct | -3.9 dB/oct |
| 4 kHz / 8 kHz re 1 kHz | -19 / -29 dB | -6 / -20 dB (glass dip + frame air) |
| Biggest sudden rise (sleep) | 3.2 dB | 1.9 dB |
| Ticks you could pick out (2–5 kHz) | 0.6 a second | 2.4 a second (drops on the glass) |
| Crest | 14.2 dB | 12.9 dB |
| Left/right | centred | window 1–2 dB to the left |
| Loudness | -28.4 dB | -28.2 dB |
| Loop seam (before encoding) | | under one normal sample step |
Still unknown until heard: whether it actually reads as "outside" to the owner, on the iPad's speakers and at night.

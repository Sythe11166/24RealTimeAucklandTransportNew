# Rain at bedtime without touching the iPad (iPad Shortcuts)

iPadOS never lets a web page start sound by itself, so the dashboard's rain needs one tap after a reload. To have no touch at all, an iPad Shortcuts automation plays the rain instead. Shortcuts runs on the iPad itself, with nothing new listening on the network.

The file: https://sythe11166.github.io/24RealTimeAucklandTransportNew/data/rain-outside-2h.m4a
(the "outside" sound, 2 hours, 20 s fade in, 1 min fade out, about 45 MB).

1. Download the file once: open the link in Safari on the iPad, tap Share, then Save to Files, and keep it in On My iPad.
2. In Settings › Rain sound on the dashboard, choose Off, so the two don't play together.
3. Shortcuts app › Automation › New Automation › Time of Day: pick your night screen time (10:00pm), Daily, and choose Run Immediately (turn Notify When Run off if you want no banner).
4. New Blank Automation, then add, in order:
   - Set Volume: 30% (pick what suits; the dashboard's night level is about 25-30%).
   - File: tap "File" and pick rain-outside-2h.m4a (turn Show Document Picker off).
   - Play Sound: input = File.
5. Done. It starts at that time every night and fades out by itself after two hours.

To stop it early: open the Shortcuts app and tap the stop button on the running automation, or skip a night by turning the automation off.
Not tested on the iPad from here (no device access); the steps follow Apple's Shortcuts actions as of iPadOS 26.

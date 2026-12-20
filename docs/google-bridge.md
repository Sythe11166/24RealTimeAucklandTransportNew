# Google bridge: your calendar and Gmail on GlanceOS

Up next (calendar) and Inbox (Gmail) on the Smart Stack read a small script that lives in **your own Google account**. Google runs it, not the iPad and not GitHub. It is read-only: it can't send, delete, archive, mark as read or change anything.

## What it shares with the iPad
- Gmail: how many unread emails are in your Primary inbox (up to 99+), and the newest three: sender name, subject and a short preview. Never the message itself, email addresses, attachments or anything older.
- Calendar: today's and tomorrow's events from the calendars switched on in Google Calendar: title, times, the first part of the place, and the calendar's colour.
- It answers only when the request carries your key. Without it the answer is "no" and nothing is read.

## Set it up (about 10 minutes, on a computer)
1. Go to https://script.google.com and click **New project**. Name it "GlanceOS bridge".
2. In the editor, delete what's in `Code.gs` and paste in [`tools/google-bridge/Code.gs`](../tools/google-bridge/Code.gs).
3. Click the cog (**Project Settings**), tick **Show "appsscript.json" manifest file in editor**, go back to the editor, open `appsscript.json` and replace it with [`tools/google-bridge/appsscript.json`](../tools/google-bridge/appsscript.json). This is what limits it to read-only access and turns on the Gmail and Calendar services.
4. Choose **setup** in the function menu at the top and click **Run**. Google asks for permission:
   - It will say "Google hasn't verified this app". That's expected: it's your own script. Click **Advanced**, then **Go to GlanceOS bridge (unsafe)**.
   - Check the list says it can **view** your email and **view** your calendars (read-only), then **Allow**.
   - Open **Execution log**: it prints your key. Copy it.
5. Click **Deploy → New deployment**, choose type **Web app**, set **Execute as: Me** and **Who has access: Anyone**, then **Deploy**. Copy the **Web app URL** (it ends in `/exec`).
   "Anyone" only means a request can reach the script; without your key it reads nothing and answers "no".
6. On the iPad: **Settings → Smart stack → Google calendar and Gmail**. Paste the URL into **Bridge address** and the key into **Key**. Status changes to "Connected" within a few seconds.

## Good to know
- **Privacy on the wall:** Inbox shows subjects and previews like Gmail's own widget. Settings → Smart stack → **Show subjects and previews** off shows senders only.
- **When it shows:** Inbox only when there is something unread; Up next only while something is left today or anything is on tomorrow; Day off only when the next public holiday is 14 days away or less.
- **Battery and heat:** the iPad asks once every 5 minutes at most, never on the night screen, the away screen or when the page is hidden. The script keeps its answer for 4 minutes.
- **A new key:** run **setup** again; the old key stops working at once. Paste the new one on the iPad.
- **Turning it off:** clear the address on the iPad, or delete the deployment (Deploy → Manage deployments), or remove the script's access at https://myaccount.google.com/permissions.
- **Changing the script:** after editing, use Deploy → Manage deployments → edit → **New version**, so the same URL keeps working.
- **Apple Calendar:** events in iCloud aren't read yet. If you'd like them, publish that calendar as a link and we can add it to the script (anyone with that link could see it, so it's off by default).

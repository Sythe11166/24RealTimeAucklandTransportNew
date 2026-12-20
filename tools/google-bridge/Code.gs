/* GlanceOS bridge: your calendar and unread Gmail for the iPad's Smart Stack (owner, 20 Dec 2026).

   What it is: a small script in YOUR Google account, run by Google (not your iPad, not GitHub). The iPad asks it every few
   minutes; it answers with a short summary. Setup: docs/google-bridge.md.

   Read-only by design:
   - It uses Google's read-only permissions only (see appsscript.json): it cannot send, delete, archive, mark read or change
     anything in Gmail or Calendar.
   - It answers only when the request carries your key (a long random secret saved in Script properties as KEY, and on the iPad).
     Without it the answer is {"ok":false} and nothing is read.
   - It returns as little as possible: an unread count, the newest three unread (sender name, subject, a short preview) and
     today's and tomorrow's events (title, times, place, colour). Never message bodies, addresses, attendees or attachments.
   - Nothing is stored or logged. A 4-minute cache keeps Google's daily limits far away.
*/
var TZ = 'Pacific/Auckland';
var CACHE_S = 240;

function doGet(e) {
  var key = PropertiesService.getScriptProperties().getProperty('KEY');
  var given = e && e.parameter && e.parameter.k;
  if (!key || key.length < 16 || !given || given !== key) return out_({ ok: false, e: 'key' });
  var cache = CacheService.getScriptCache(), hit = cache.get('g1');
  if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
  var res = { ok: true, v: 1, at: Date.now(), mail: null, cal: null };
  try { res.mail = mail_(); } catch (x) { res.mailErr = 'mail'; }
  try { res.cal = cal_(); } catch (x) { res.calErr = 'calendar'; }
  var txt = JSON.stringify(res);
  cache.put('g1', txt, CACHE_S);
  return ContentService.createTextOutput(txt).setMimeType(ContentService.MimeType.JSON);
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function clip_(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) : s; }
function head_(msg, name) { var h = (msg.payload && msg.payload.headers) || []; for (var i = 0; i < h.length; i++) if (String(h[i].name).toLowerCase() === name) return h[i].value; return ''; }
function sender_(from) {                       /* "Mighty Ape <orders@mightyape.co.nz>" -> "Mighty Ape"; an address alone -> the part before @ */
  var m = String(from || '').match(/^\s*"?([^"<]+?)"?\s*<[^>]+>\s*$/);
  if (m) return clip_(m[1], 60);
  return clip_(String(from || '').replace(/[<>]/g, '').split('@')[0], 60);
}

/* Unread in the Primary inbox (what the Gmail app's badge counts with inbox tabs on): count up to 100, newest three. */
function mail_() {
  var q = 'in:inbox is:unread category:primary';
  var L = Gmail.Users.Threads.list('me', { q: q, maxResults: 100 });
  var th = (L && L.threads) || [], n = th.length, out = [];
  for (var i = 0; i < th.length && out.length < 3; i++) {
    var t = Gmail.Users.Threads.get('me', th[i].id, { format: 'metadata', metadataHeaders: ['From', 'Subject'] });
    var ms = (t && t.messages) || [], msg = null;
    for (var j = ms.length - 1; j >= 0; j--) if ((ms[j].labelIds || []).indexOf('UNREAD') >= 0) { msg = ms[j]; break; }
    msg = msg || ms[ms.length - 1];
    if (!msg) continue;
    out.push({ id: clip_(th[i].id, 40), f: sender_(head_(msg, 'from')), s: clip_(head_(msg, 'subject'), 120), p: clip_(msg.snippet, 140), t: +msg.internalDate || 0 });
  }
  return { n: n, more: !!(L && L.nextPageToken), m: out };
}

/* Today's and tomorrow's events from the calendars you have switched on in Google Calendar (up to 6 of them). */
function cal_() {
  var now = new Date(), day = Utilities.formatDate(now, TZ, 'yyyy-MM-dd');
  var from = new Date(Utilities.formatDate(now, TZ, "yyyy-MM-dd'T'00:00:00XXX"));
  var to = new Date(from.getTime() + 2 * 864e5 + 3 * 36e5);
  var cals = (Calendar.CalendarList.list({ minAccessRole: 'reader' }).items || []).filter(function (c) { return c.selected !== false && !c.hidden; }).slice(0, 6);
  var ev = [];
  cals.forEach(function (c) {
    var r = Calendar.Events.list(c.id, { timeMin: from.toISOString(), timeMax: to.toISOString(), singleEvents: true, orderBy: 'startTime', maxResults: 25 });
    (r.items || []).forEach(function (x) {
      if (x.status === 'cancelled' || x.transparency === 'transparent' && !x.summary) return;
      var me = (x.attendees || []).filter(function (a) { return a.self; })[0];
      if (me && me.responseStatus === 'declined') return;
      var ad = !!(x.start && x.start.date);
      var s = ad ? new Date(x.start.date + 'T00:00:00' + offset_(x.start.date)).getTime() : new Date(x.start.dateTime).getTime();
      var en = ad ? new Date(x.end.date + 'T00:00:00' + offset_(x.end.date)).getTime() : new Date(x.end.dateTime).getTime();
      ev.push({ id: clip_(x.id, 60), t: clip_(x.summary || 'Busy', 80), s: s, e: en, ad: ad, loc: clip_(String(x.location || '').split(',')[0], 50), c: /^#[0-9a-f]{6}$/i.test(c.backgroundColor || '') ? c.backgroundColor : '' });
    });
  });
  ev.sort(function (a, b) { return a.s - b.s; });
  return { day: day, ev: ev.slice(0, 30) };
}
function offset_(ds) { return Utilities.formatDate(new Date(ds + 'T12:00:00Z'), TZ, 'XXX'); }

/* Run once from the editor (Run -> setup) to create your key; it is printed in the log. Copy it to the iPad (Settings -> Smart
   stack -> Google). Running it again makes a new key and the old one stops working. */
function setup() {
  var k = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty('KEY', k);
  CacheService.getScriptCache().remove('g1');
  Logger.log('Your GlanceOS key (copy it to the iPad): ' + k);
}

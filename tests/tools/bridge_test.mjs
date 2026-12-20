// Runs tools/google-bridge/Code.gs with fake Google services: the key gate, the answer's shape, read-only calls only, the cache.
import fs from 'fs'; import vm from 'vm';
const code = fs.readFileSync(new URL('../../tools/google-bridge/Code.gs', import.meta.url), 'utf8');
const calls = []; let props = { KEY: 'k'.repeat(32) }, cache = {};
const now = Date.parse('2026-12-19T23:17:00Z');
const ctx = {
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k], setProperty: (k, v) => { props[k] = v } }) },
  CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v }, remove: k => { delete cache[k] } }) },
  ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ t, setMimeType() { return this } }) },
  Utilities: { getUuid: () => 'abcd-ef01-2345-6789', formatDate: (d, tz, f) => f === 'XXX' ? '+13:00' : f === 'yyyy-MM-dd' ? '2026-12-20' : '2026-12-20T00:00:00+13:00' },
  Logger: { log() {} },
  Gmail: { Users: { Threads: {
    list: (u, o) => { calls.push('threads.list ' + o.q); return { threads: [{ id: 't1' }, { id: 't2' }, { id: 't3' }, { id: 't4' }] } },
    get: (u, id, o) => { calls.push('threads.get ' + o.format); return { messages: [{ labelIds: ['UNREAD'], snippet: 'Hello there <b>x</b>', internalDate: String(now - 6e5), payload: { headers: [{ name: 'From', value: '"Mighty Ape" <orders@mightyape.co.nz>' }, { name: 'Subject', value: 'Shipped ' + id }] } }] } } } } },
  Calendar: { CalendarList: { list: () => ({ items: [{ id: 'primary', backgroundColor: '#9fe1e7', selected: true }, { id: 'hidden', hidden: true }] }) },
    Events: { list: (id, o) => { calls.push('events.list ' + id); return { items: [
      { id: 'e1', summary: 'Lunch with Sam', start: { dateTime: '2026-12-20T12:30:00+13:00' }, end: { dateTime: '2026-12-20T13:30:00+13:00' }, location: 'Ponsonby Rd, Auckland' },
      { id: 'e2', summary: 'Declined thing', start: { dateTime: '2026-12-20T15:00:00+13:00' }, end: { dateTime: '2026-12-20T16:00:00+13:00' }, attendees: [{ self: true, responseStatus: 'declined' }] },
      { id: 'e3', summary: 'Holiday', start: { date: '2026-12-21' }, end: { date: '2026-12-22' } }] } } } },
  Date, JSON, String, Math
};
vm.createContext(ctx); vm.runInContext(code, ctx);
const bad = [], get = k => JSON.parse(ctx.doGet({ parameter: k === undefined ? {} : { k } }).t);
if (get().ok !== false || get('wrong').ok !== false) bad.push('answers without the key');
if (calls.length) bad.push('read data without the key: ' + calls);
const r = get(props.KEY);
if (!r.ok || r.mail.n !== 4 || r.mail.m.length !== 3) bad.push('mail ' + JSON.stringify(r.mail));
if (r.mail.m[0].f !== 'Mighty Ape' || /@/.test(JSON.stringify(r.mail))) bad.push('sender or address leaked ' + r.mail.m[0].f);
if (r.cal.ev.length !== 2 || r.cal.ev.some(e => /Declined/.test(e.t))) bad.push('calendar ' + JSON.stringify(r.cal.ev.map(e => e.t)));
if (!r.cal.ev.find(e => e.ad)) bad.push('all-day event missing');
if (calls.some(c => /hidden/.test(c))) bad.push('read a hidden calendar');
if (calls.some(c => !/^(threads\.(list|get)|events\.list)/.test(c))) bad.push('unexpected call');
const n = calls.length; get(props.KEY); if (calls.length !== n) bad.push('cache not used');
console.log(JSON.stringify(r).slice(0, 300));
console.log(bad.length ? 'bridge FAIL ' + bad.join('; ') : 'bridge ok');

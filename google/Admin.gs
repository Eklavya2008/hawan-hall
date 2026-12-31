/* ---------- Member code, admin code, and what the admin can do in the app ---------- */

/** Codes ignore spaces, dashes and capitals, so "km4 p7x" and "KM4-P7X" are the same. */
const code_ = v => String(v == null ? '' : v).toUpperCase().replace(/[^A-Z0-9]/g, '');
const codes_ = set => ({ member: code_(set['Member code']), admin: code_(set['Admin code']) });
const newCode_ = n => { const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let o = ''; while (o.length < n) o += (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').match(/../g).map(x => parseInt(x, 16)).filter(x => x < 224).map(x => abc[x % 32]).join(''); return o.slice(0, n).replace(/(.{3,4})(?=.{3})/g, '$1 ').trim(); };

/** A signed pass. It stops working when it expires or when the code in the Settings tab is changed. */
function pass_(role, until, code) {
  return role + '.' + until + '.' + Utilities.base64EncodeWebSafe(sign_(role + '|' + until + '|' + code));
}
function sign_(text) {
  const props = PropertiesService.getScriptProperties();
  let key = props.getProperty('secret');
  if (!key) { key = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('secret', key); }
  return Utilities.computeHmacSha256Signature(text, key);
}
function role_(pass, set) {
  const p = String(pass || '').split('.'), c = codes_(set || settings_());
  if (p.length !== 3 || ['member', 'admin'].indexOf(p[0]) < 0 || !c[p[0]] || !(+p[1] > Date.now())) return '';
  return pass_(p[0], p[1], c[p[0]]) === String(pass) ? p[0] : '';
}
/** With no member code in the Settings tab, anyone can book. */
const mayBook_ = (pass, set) => !codes_(set).member || !!role_(pass, set);

function signIn(code) {
  const cache = CacheService.getScriptCache(), set = settings_(), c = codes_(set), typed = code_(String(code || '').slice(0, 60)), tries = +(cache.get('tries') || 0);
  if (tries >= 30) return { ok: false, msg: 'Too many wrong codes. Please try again in 15 minutes.' };
  const role = !typed ? '' : typed === c.member ? 'member' : typed === c.admin ? 'admin' : '';
  if (!role) { cache.put('tries', tries + 1, 900); return { ok: false, msg: 'That code is not right. Please check it and try again.' }; }
  if (role === 'admin' && typed.length < 8) return { ok: false, msg: 'The admin code is too short to be safe. Make it at least 8 letters or numbers in the Settings tab.' };
  const until = Date.now() + 864e5; // a day at most; the app itself asks again each time it is opened
  return { ok: true, role: role, pass: pass_(role, until, typed) };
}

/** Names, phone numbers and donations. Only ever returned to a valid admin pass. */
function adminData(pass) {
  const set = settings_();
  if (role_(pass, set) !== 'admin') return { ok: false, out: true, msg: 'Please enter the admin code again.' };
  const rows = rows_('Bookings').filter(r => r[0]), today = now_('yyyy-MM-dd'), txt = v => String(v == null ? '' : v).replace(/^'/, ''), on = v => v instanceof Date ? day_(v) : '';
  const list = rows.filter(r => { const d = day_(r[4]), s = r[18]; return (s === 'Cancelled' && r[16] === true) || ['Awaiting payment', 'Payment to check'].indexOf(s) >= 0 || (r[2] !== 'Event' && d >= today && ['Requested', 'Confirmed'].indexOf(s) >= 0); })
    .map(r => ({ id: r[0], kind: r[2], what: txt(r[3]), date: day_(r[4]), time: time_(r[5]), place: txt(r[6]), name: txt(r[7]), phone: txt(r[8]), email: txt(r[9]), pref: txt(r[11]), people: r[12], family: r[13], priest: txt(r[17]), status: r[18], paid: r[16] === true, amount: +r[23] || 0, said: !!r[21], pay: r[2] === 'Event' ? '' : String(r[26] || 'Interac') }))
    .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : min_(a.time) - min_(b.time)).slice(0, 300);
  const pay = rows.filter(r => r[16] === true).map(r => ({ id: r[0], on: on(r[24]), kind: r[2], what: txt(r[3]), name: txt(r[7]), amt: +r[23] || 0, back: r[18] === 'Cancelled' })).reverse();
  const since = day_(new Date(Date.now() - 30 * 864e5)), events = rows_('Events').filter(r => r[0] && r[1]).map(r => ({ name: String(r[0]).trim(), date: day_(r[1]), time: time_(r[2]) })).filter(e => e.date >= since).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  const guests = rows.filter(r => r[2] === 'Event' && r[18] === 'Confirmed' && day_(r[4]) >= since).slice(-2000).map(r => ({ id: r[0], ev: txt(r[3]) + '|' + day_(r[4]), name: txt(r[7]), phone: txt(r[8]), email: txt(r[9]), people: +r[12] || 1, came: +r[25] || 0, tk: ticket_(r[0]) }));
  return { ok: true, list: list, events: events, guests: guests, pay: pay, fee: +(set['Donation amount'] || '').replace(/[^\d.]/g, '') || 250, wait: rows.filter(r => ['Awaiting payment', 'Payment to check'].indexOf(r[18]) >= 0).length, test: testing_(set) };
}

/** The same decisions as the approver's email buttons, made from inside the app. */
function adminDo(pass, id, action, priest, amount) {
  if (role_(pass) !== 'admin') return { ok: false, out: true, msg: 'Please enter the admin code again.' };
  const r = rows_('Bookings').find(r => r[0] && r[0] === id);
  if (!r) return { ok: false, msg: 'That booking is no longer in the sheet.' };
  const res = decide(id, r[20], action, priest, amount);
  res.msg = res.msg.replace(' Please open the email again.', '').replace('open the same email again and press Refund sent', 'press Refund sent on this booking here');
  res.data = adminData(pass);
  return res;
}

/* ---------- Event tickets ---------- */

/** The text inside a ticket's QR code. The last part can only be made here, so a ticket cannot be invented. */
const ticket_ = id => id + '-' + sign_('ticket|' + id).slice(0, 8).map(b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b & 31]).join('');

/** How many people came in on one ticket. It is the whole number, not an addition, so sending it twice changes nothing. */
function adminCome(pass, id, came) {
  if (role_(pass) !== 'admin') return { ok: false, out: true, msg: 'Please enter the admin code again.' };
  const n = Number(came), lock = LockService.getScriptLock();
  if (!Number.isInteger(n) || n < 0 || n > 999) return { ok: false, msg: 'Please check the number of people.' };
  if (!lock.tryLock(20000)) return { ok: false, again: true, msg: 'Please try again in a moment.' };
  try {
    const i = rows_('Bookings').findIndex(r => r[0] && r[0] === id && r[2] === 'Event' && r[18] === 'Confirmed');
    if (i < 0) return { ok: false, msg: 'This registration was cancelled or is not in the sheet.', data: adminData(pass) };
    SpreadsheetApp.getActive().getSheetByName('Bookings').getRange(i + 2, HEAD.indexOf('People came') + 1).setValue(n);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  return { ok: true, data: adminData(pass) };
}

/** Puts a new event up for registration, from the admin page. */
function addEvent(pass, e) {
  if (role_(pass) !== 'admin') return { ok: false, out: true, msg: 'Please enter the admin code again.' };
  const t = (v, n) => { v = String(v == null ? '' : v).replace(/[\u0000-\u001f|]+/g, ' ').trim().slice(0, n); return /^[=+\-@]/.test(v) ? "'" + v : v; };
  const q = String(e && e.date).match(/^(\d{4})-(\d\d)-(\d\d)$/), d = q && new Date(+q[1], q[2] - 1, +q[3], 12), name = t(e && e.name, 80), time = time_(e && e.time);
  if (!name) return { ok: false, msg: 'Please give the event a name.' };
  if (!d || d.getDate() !== +q[3] || e.date < now_('yyyy-MM-dd')) return { ok: false, msg: 'Please choose a date that has not passed.' };
  if (!time) return { ok: false, msg: 'Please choose a time.' };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, msg: 'Please try again in a moment.' };
  try {
    if (rows_('Events').some(r => r[0] && r[1] && String(r[0]).trim().toLowerCase() === name.toLowerCase() && day_(r[1]) === e.date)) return { ok: false, msg: 'That event is already listed on this date.' };
    SpreadsheetApp.getActive().getSheetByName('Events').appendRow([name, d, time, t(e.about, 200)]);
    SpreadsheetApp.flush();
    changed_();
  } finally { lock.releaseLock(); }
  return { ok: true, msg: 'The event is open for registration.', data: adminData(pass) };
}

/** A QR code (version 2, quality level Q) as rows of 0 and 1. Only capital letters, digits and dashes, up to 29 of them. */
const qr_ = (text) => {
  const N = 25, abc = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:', bits = [], put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push(v >> i & 1); };
  put(2, 4); put(text.length, 9);
  for (let i = 0; i < text.length; i += 2) i + 1 < text.length ? put(abc.indexOf(text[i]) * 45 + abc.indexOf(text[i + 1]), 11) : put(abc.indexOf(text[i]), 6);
  put(0, Math.min(4, 176 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let i = 0; data.length < 22; i++) data.push(i % 2 ? 17 : 236);
  const exp = [], log = []; for (let i = 0, x = 1; i < 255; i++) { exp[i] = x; log[x] = i; x *= 2; if (x > 255) x ^= 285; }
  const mul = (a, b) => a && b ? exp[(log[a] + log[b]) % 255] : 0;
  let gen = [1]; for (let i = 0; i < 22; i++) { const g = gen.concat(0); gen.forEach((v, j) => { g[j + 1] ^= mul(v, exp[i]); }); gen = g; }
  const rem = data.concat(Array(22).fill(0)); for (let i = 0; i < 22; i++) { const f = rem[i]; gen.forEach((v, j) => { rem[i + j] ^= mul(v, f); }); }
  const m = Array.from({ length: N }, () => Array(N).fill(null)), set = (r, c, v) => { if (r >= 0 && c >= 0 && r < N && c < N) m[r][c] = v ? 1 : 0; };
  [[0, 0], [0, N - 7], [N - 7, 0]].forEach(p => { for (let r = -1; r < 8; r++) for (let c = -1; c < 8; c++) set(p[0] + r, p[1] + c, r >= 0 && r < 7 && c >= 0 && c < 7 && (r % 6 === 0 || c % 6 === 0 || (r > 1 && r < 5 && c > 1 && c < 5))); });
  for (let r = -2; r < 3; r++) for (let c = -2; c < 3; c++) set(18 + r, 18 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  for (let i = 8; i < N - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  let f = 24 << 10; for (let i = 14; i >= 10; i--) if (f >> i & 1) f ^= 1335 << (i - 10);
  f = (24 << 10 | f) ^ 21522;
  for (let i = 0; i < 15; i++) { const b = f >> i & 1; i < 6 ? set(i, 8, b) : i < 8 ? set(i + 1, 8, b) : set(N - 15 + i, 8, b); i < 8 ? set(8, N - 1 - i, b) : i < 9 ? set(8, 7, b) : set(8, 14 - i, b); }
  set(N - 8, 8, 1);
  const all = []; data.concat(rem.slice(22)).forEach(v => { for (let i = 7; i >= 0; i--) all.push(v >> i & 1); });
  let k = 0, up = true;
  for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (let d = 0; d < 2; d++) if (m[r][c - d] === null) m[r][c - d] = (all[k++] || 0) ^ ((r + c - d) % 2 ? 0 : 1); } up = !up; }
  return m;
};

/** The same code as a small black and white PNG picture, made here so no ticket is ever sent to another website. */
function ticketPng_(text) {
  const m = qr_(text), S = 10, E = 4, W = (m.length + 2 * E) * S, raw = [];
  for (let y = 0; y < W; y++) { raw.push(0); const row = m[Math.floor(y / S) - E] || []; for (let x = 0; x < W; x += 8) { let b = 0; for (let i = 0; i < 8; i++) b = b << 1 | (row[Math.floor((x + i) / S) - E] ? 0 : 1); raw.push(b); } }
  const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const be = n => [n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255], crc = a => { let c = 0xffffffff; a.forEach(b => { c = table[(c ^ b) & 255] ^ (c >>> 8); }); return (c ^ 0xffffffff) >>> 0; };
  const part = (name, body) => { const a = name.split('').map(x => x.charCodeAt(0)).concat(body); return be(body.length).concat(a, be(crc(a))); };
  let a = 1, b = 0; raw.forEach(v => { a = (a + v) % 65521; b = (b + a) % 65521; });
  const L = raw.length, zip = [120, 1, 1, L & 255, L >> 8, ~L & 255, ~L >> 8 & 255].concat(raw, be((b << 16 | a) >>> 0));
  const bytes = [137, 80, 78, 71, 13, 10, 26, 10].concat(part('IHDR', be(W).concat(be(W), [1, 0, 0, 0, 0])), part('IDAT', zip), part('IEND', []));
  return Utilities.newBlob(bytes.map(v => v > 127 ? v - 256 : v), 'image/png', 'ticket.png');
}

/** The door used by the version of the app that lives on its own web address. Only these functions can be reached through it. */
function doPost(e) {
  let out;
  try {
    const q = JSON.parse(e.postData.contents), open = { getData: getData, getStatus: getStatus, book: book, donationSent: donationSent, signIn: signIn, adminData: adminData, adminDo: adminDo, adminCome: adminCome, addEvent: addEvent };
    if (!Object.prototype.hasOwnProperty.call(open, q.f)) throw new Error('Unknown request');
    out = { v: open[q.f].apply(null, Array.isArray(q.a) ? q.a.slice(0, 6) : []) };
  } catch (x) { console.error('Request failed: ' + x); out = { err: 'failed' }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- Member code, admin code, and what the admin can do in the app ---------- */

/** Codes ignore spaces, dashes and capitals, so "km4 p7x" and "KM4-P7X" are the same. */
const code_ = v => String(v == null ? '' : v).toUpperCase().replace(/[^A-Z0-9]/g, '');
const codes_ = set => ({ member: code_(set['Member code']), admin: code_(set['Admin code']) });
const newCode_ = n => { const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let o = ''; while (o.length < n) o += (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').match(/../g).map(x => parseInt(x, 16)).filter(x => x < 224).map(x => abc[x % 32]).join(''); return o.slice(0, n).replace(/(.{3,4})(?=.{3})/g, '$1 ').trim(); };

/** A signed pass. It stops working when it expires or when the code in the Settings tab is changed. */
function pass_(role, until, code) {
  const props = PropertiesService.getScriptProperties();
  let key = props.getProperty('secret');
  if (!key) { key = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('secret', key); }
  return role + '.' + until + '.' + Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(role + '|' + until + '|' + code, key));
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
  const list = rows.filter(r => { const d = day_(r[4]), s = r[18]; return (s === 'Cancelled' && r[16] === true) || ['Awaiting payment', 'Payment to check'].indexOf(s) >= 0 || (d >= today && ['Requested', 'Confirmed'].indexOf(s) >= 0); })
    .map(r => ({ id: r[0], kind: r[2], what: txt(r[3]), date: day_(r[4]), time: time_(r[5]), place: txt(r[6]), name: txt(r[7]), phone: txt(r[8]), email: txt(r[9]), pref: txt(r[11]), people: r[12], family: r[13], priest: txt(r[17]), status: r[18], paid: r[16] === true, amount: +r[23] || 0, said: !!r[21] }))
    .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : min_(a.time) - min_(b.time)).slice(0, 300);
  const pay = rows.filter(r => r[16] === true).map(r => ({ id: r[0], on: on(r[24]), kind: r[2], what: txt(r[3]), name: txt(r[7]), amt: +r[23] || 0, back: r[18] === 'Cancelled' })).reverse();
  return { ok: true, list: list, pay: pay, fee: +(set['Donation amount'] || '').replace(/[^\d.]/g, '') || 250, wait: rows.filter(r => ['Awaiting payment', 'Payment to check'].indexOf(r[18]) >= 0).length, test: testing_(set) };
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

/** The door used by the version of the app that lives on its own web address. Only these functions can be reached through it. */
function doPost(e) {
  let out;
  try {
    const q = JSON.parse(e.postData.contents), open = { getData: getData, getStatus: getStatus, book: book, donationSent: donationSent, signIn: signIn, adminData: adminData, adminDo: adminDo };
    if (!Object.prototype.hasOwnProperty.call(open, q.f)) throw new Error('Unknown request');
    out = { v: open[q.f].apply(null, Array.isArray(q.a) ? q.a.slice(0, 6) : []) };
  } catch (x) { console.error('Request failed: ' + x); out = { err: 'failed' }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

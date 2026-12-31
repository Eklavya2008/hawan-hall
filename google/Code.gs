/**
 * Hawan & Hall booking app. Everything is stored in this spreadsheet.
 * @OnlyCurrentDoc
 */
const HEAD = ['Booking no.', 'Booked on', 'Type', 'Details', 'Date', 'Time', 'Place', 'Name', 'Phone', 'Email', 'Address', 'Priest preference', 'People', 'Family members', 'Newsletter', 'Event updates', 'Donation received', 'Priest assigned', 'Status', 'Emails sent', 'Key', 'Payment done pressed', 'Member key', 'Amount received', 'Paid on', 'People came', 'Payment method'];
const VERSION = '13', LONG = 120; // LONG = minutes a booking takes
const RITES = ['General hawan', 'Garbhadhan', 'Punsavan', 'Simantonnayan', 'Jatakarma', 'Namkaran', 'Nishkraman', 'Annaprashan', 'Chudakarma (Mundan)', 'Karnavedh', 'Upanayan', 'Vedarambh', 'Samavartan', 'Vivah', 'Vanaprasth', 'Sanyas', 'Antyeshti'];
const OCCASIONS = ['Birthday', 'Engagement', 'Anniversary', 'Prayer meeting', 'Community gathering', 'Other function'];
const PAYBY = { Interac: 'Interac e-Transfer', Cash: 'Cash at the event', Cheque: 'Cheque at the event' };
const off_ = r => r[26] === 'Cash' || r[26] === 'Cheque'; // paid in a white envelope at the event
const EMAIL = /^[^\s,;<>@]+@[^\s,;<>@]+\.[^\s,;<>@]+$/;

/** Run once. Creates the tabs; leaves any that already exist alone. */
function setup() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('setup') === VERSION) return; // already done, so running it again (by anyone) changes nothing
  const ss = SpreadsheetApp.getActive();
  ss.setSpreadsheetTimeZone('America/Toronto');
  if (ss.getName() === 'Untitled spreadsheet') ss.rename('Hawan & Hall Bookings');
  let s = ss.getSheetByName('Bookings');
  if (!s) {
    s = ss.insertSheet('Bookings', 0);
    title_(s, HEAD);
    s.setFrozenColumns(1);
    const n = s.getMaxRows() - 1;
    s.getRange(2, 2, n).setNumberFormat('mmm d, yyyy h:mm am/pm');
    s.getRange(2, 5, n).setNumberFormat('ddd, mmm d, yyyy');
    s.getRange(2, 6, n, 7).setNumberFormat('@');
    [95, 160, 80, 190, 140, 80, 220, 150, 120, 200, 240, 170, 70, 120, 90, 110, 140, 170, 110, 160].forEach((w, i) => s.setColumnWidth(i + 1, w));
  }
  if (!ss.getSheetByName('Events')) {
    s = ss.insertSheet('Events');
    title_(s, ['Event', 'Date', 'Time', 'Details']);
    s.getRange('B2:B').setNumberFormat('ddd, mmm d, yyyy'); s.getRange('C2:C').setNumberFormat('@');
    s.getRange('A2:D2').setValues([['Evening of Music', new Date(Date.now() + 14 * 864e5), '4:00 PM', 'Songs and music for the whole family']]);
    s.setColumnWidth(1, 240).setColumnWidth(2, 150).setColumnWidth(4, 320);
  }
  if (!ss.getSheetByName('Closed times')) {
    s = ss.insertSheet('Closed times');
    title_(s, ['Day or date', 'Time (blank = all day)', 'Reason']);
    s.getRange('A2:C').setNumberFormat('@');
    s.getRange('A2:C3').setValues([['Sunday', '1:00 PM', 'Weekly class'], ['Thursday', '1:00 PM', 'Cleaning']]);
    s.setColumnWidth(1, 160).setColumnWidth(2, 180).setColumnWidth(3, 240);
    s.getRange('A1').setNote('A weekday such as Sunday closes that time every week. A date such as 2027-01-15 closes one day.');
  }
  if (!ss.getSheetByName('Settings')) {
    s = ss.insertSheet('Settings');
    title_(s, ['Setting', 'Value', 'What it does']);
    s.getRange('A2:C').setNumberFormat('@');
    s.setColumnWidth(1, 160).setColumnWidth(2, 320).setColumnWidth(3, 560);
  }
  s = ss.getSheetByName('Settings');
  title_(s, ['Setting', 'Value', 'What it does']);
  s.getRange('A2:C').setNumberFormat('@');
  s.setColumnWidth(1, 160).setColumnWidth(2, 320).setColumnWidth(3, 620);
  const have = rows_('Settings').map(r => r[0]);
  [['App name', 'Hawan & Hall', 'The name people see in the app and in every email.'],
   ['Address', '', 'Where the hall is. Shown in the app, the emails and calendar invites. Blank = not shown.'],
   ['Test mode', 'ON', 'ON = every email goes only to the test email below. TESTERS = people who try the app get their own emails, marked as a test. OFF = real bookings.'],
   ['Test email', '', 'Type your own email here. It receives every email while test mode is on.'],
   ['Contact phone', '', 'Phone shown in the app and the emails.'],
   ['Contact email', '', 'Email shown in the app and the emails, for questions.'],
   ['Approval email', '', 'Where admin emails go when Admin emails is ON.'],
   ['Admin emails', 'OFF', 'OFF = the admin gets no emails and approves everything in the app. ON = the admin also gets an email for each new request and each Payment done. People booking get their emails either way.'],
   ['Booking times', '9:00 AM, 11:00 AM, 1:00 PM, 4:00 PM', 'Times people can choose, separated by commas.'],
   ['Donation amount', '250', 'Dollars.'],
   ['Hall capacity', '', 'Most people allowed for bookings at the hall. Blank = no limit.'],
   ['Book ahead (months)', '12', 'How far ahead people can book.'],
   ['Interac email', '', 'Where donations are sent. Leave blank to show only the Payment done button.'],
   ['Member code', newCode_(6), 'People type this once before their first booking. Change it any time; everyone is then asked again. Blank = no code needed.'],
   ['Admin code', newCode_(12), 'Opens the admin page in the app: donations and bookings. Keep it private. At least 8 letters or numbers. Changing it signs every admin out. Blank = off.'],
   ['Picture address', '', 'Optional. The web folder with the email pictures, such as https://name.github.io/app/img/. Blank = the usual pictures.']
  ].forEach(x => { const i = have.indexOf(x[0]); if (i < 0) s.appendRow(x); else s.getRange(i + 2, 3).setValue(x[2]); });
  s = ss.getSheetByName('Bookings');
  title_(s, HEAD);
  const n = s.getMaxRows() - 1, all = s.getRange(2, 1, n, HEAD.length);
  s.getRange(2, 19, n).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Requested', 'Awaiting payment', 'Payment to check', 'Confirmed', 'Declined', 'Cancelled'], true).build());
  s.setConditionalFormatRules([['Declined', '#e6e6e6'], ['Cancelled', '#e6e6e6'], ['Confirmed', '#dcf3df'], ['Requested', '#fff3d1'], ['Awaiting payment', '#fde8d0'], ['Payment to check', '#dbeaf7']].map(c =>
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$S2="' + c[0] + '"').setBackground(c[1]).setRanges([all]).build()));
  rows_('Bookings').forEach((x, i) => { if (x[0] && !x[20]) s.getRange(i + 2, 21).setValue(Utilities.getUuid()); if (x[0] && !x[22]) s.getRange(i + 2, 23).setValue(Utilities.getUuid()); });
  s.getRange(2, 24, n).setNumberFormat('$#,##0.00');
  s.getRange(2, 25, n).setNumberFormat('mmm d, yyyy');
  s.setColumnWidth(24, 130).setColumnWidth(25, 120).setColumnWidth(27, 150);
  const usual = +(settings_()['Donation amount'] || '').replace(/[^\d.]/g, '') || 250;
  rows_('Bookings').forEach((x, i) => { if (x[0] && x[16] === true && x[23] === '') s.getRange(i + 2, 24, 1, 2).setValues([[usual, x[21] || x[1]]]); });
  ['Events', 'Closed times'].forEach(x => { const q = ss.getSheetByName(x); q.getRange(1, 1, 1, q.getLastColumn()).setBackground('#8a1028'); });
  money_(ss);
  s.hideColumns(20, 2);
  s.hideColumns(23);
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t)); // nothing runs on a timer or on sheet edits any more
  ss.getSheets().forEach(x => { if (/^Sheet\d*$/.test(x.getName()) && x.getLastRow() === 0) ss.deleteSheet(x); });
  ss.setActiveSheet(ss.getSheetByName('Bookings'));
  props.setProperty('setup', VERSION);
}

/** The Money tab. It is all formulas, so it adds itself up the moment a payment is recorded. */
function money_(ss) {
  const old = ss.getSheetByName('Money');
  if (old) ss.deleteSheet(old); // it holds only formulas, so nothing is lost
  const s = ss.insertSheet('Money', 1), B = 'Bookings!', AMT = B + 'X2:X', PAID = B + 'Q2:Q,TRUE', ST = B + 'S2:S', ON = B + 'Y2:Y', KIND = B + 'C2:C', live = ST + ',"<>Cancelled"';
  const fee = 'IFERROR(VALUE(REGEXREPLACE(VLOOKUP("Donation amount",Settings!A:B,2,FALSE),"[^0-9.]","")),250)';
  const sum = x => '=SUMIFS(' + [AMT, PAID, live].concat(x || []).join(',') + ')', num = x => '=COUNTIFS(' + [PAID, live].concat(x || []).join(',') + ')';
  const from = d => [ON + ',">="&' + d], month = 'EOMONTH(TODAY(),-1)+1', put = (a, v) => s.getRange(a).setValues(v);
  const head = a => s.getRange(a).setBackground('#8a1028').setFontColor('#ffffff').setFontWeight('bold');
  s.getRange('A:Q').setFontFamily('Arial').setVerticalAlignment('middle');
  put('A1', [['Money received']]);
  put('A2', [['=IF(UPPER(VLOOKUP("Test mode",Settings!A:B,2,FALSE))="OFF","This page adds itself up. Nothing to type here.","Test mode: these are practice bookings, not real money.")']]);
  put('A4:C9', [['Summary', 'Amount', 'Bookings'],
    ['Total received', sum(), num()],
    ['This month', sum(from(month)), num(from(month))],
    ['This year', sum(from('DATE(YEAR(TODAY()),1,1)')), num(from('DATE(YEAR(TODAY()),1,1)'))],
    ['Approved, waiting for payment', '=C8*' + fee, '=COUNTIF(' + ST + ',"Awaiting payment")+COUNTIF(' + ST + ',"Payment to check")'],
    ['Paid, then cancelled (refund owed?)', '=SUMIFS(' + AMT + ',' + PAID + ',' + ST + ',"Cancelled")', '=COUNTIFS(' + PAID + ',' + ST + ',"Cancelled")']]);
  put('A11:C14', [['From', 'Amount', 'Bookings']].concat([['Hawans', 'Hawan'], ['Hall bookings', 'Hall'], ['Events', 'Event']].map(x => [x[0], sum([KIND + ',"' + x[1] + '"']), num([KIND + ',"' + x[1] + '"'])])));
  put('A16:F16', [['Month', 'Total', 'Bookings', 'Hawans', 'Hall', 'Events']]);
  put('A17:F28', Array.from({ length: 12 }, (_, i) => {
    const r = 17 + i, w = [ON + ',">="&A' + r, ON + ',"<"&EDATE(A' + r + ',1)'], k = x => sum(w.concat(KIND + ',"' + x + '"'));
    return ['=EDATE(' + month + ',-' + i + ')', sum(w), num(w), k('Hawan'), k('Hall'), k('Event')];
  }));
  put('H4:O4', [['Paid on', 'Booking no.', 'Name', 'For', 'Type', 'Booking date', 'Amount', 'Status']]);
  put('H5', [['=IFERROR(SORT(FILTER({' + [ON, B + 'A2:A', B + 'H2:H', B + 'D2:D', KIND, B + 'E2:E', AMT, ST].join(',') + '},' + B + 'Q2:Q=TRUE),1,FALSE),"No payments yet")']]);
  put('H3', [['Every payment, newest first']]);
  s.getRange('A1').setFontFamily('Georgia').setFontSize(20).setFontWeight('bold').setFontColor('#8a1028');
  s.getRange('A2').setFontColor('#7a4636'); s.getRange('H3').setFontWeight('bold').setFontColor('#8a1028');
  ['A4:C4', 'A11:C11', 'A16:F16', 'H4:O4'].forEach(head);
  ['B4:C4', 'B11:C11', 'B16:F16', 'N4'].forEach(a => s.getRange(a).setHorizontalAlignment('right'));
  ['B5:B9', 'B12:B14', 'B17:B28', 'D17:F28', 'N5:N'].forEach(a => s.getRange(a).setNumberFormat('$#,##0.00'));
  ['C5:C9', 'C12:C14', 'C17:C28'].forEach(a => s.getRange(a).setNumberFormat('0'));
  s.getRange('A17:A28').setNumberFormat('mmmm yyyy').setHorizontalAlignment('left'); s.getRange('H5:H').setNumberFormat('mmm d, yyyy'); s.getRange('M5:M').setNumberFormat('ddd, mmm d, yyyy');
  s.getRange('A5:C5').setFontSize(14).setFontWeight('bold').setBackground('#ffedc2').setFontColor('#8a1028');
  ['A6:C9', 'A12:C14', 'A17:F28'].forEach(a => s.getRange(a).setBackground('#fffaf0'));
  [250, 120, 90, 100, 100, 100, 24, 110, 100, 170, 160, 80, 150, 100, 140].forEach((w, i) => s.setColumnWidth(i + 1, w));
  s.setHiddenGridlines(true).setTabColor('#f2bd45');
  s.insertChart(s.newChart().setChartType(Charts.ChartType.COLUMN).addRange(s.getRange('A16:B28')).setNumHeaders(1).setPosition(30, 1, 0, 0)
    .setOption('title', 'Money received each month').setOption('legend', { position: 'none' }).setOption('colors', ['#c7420a']).setOption('hAxis', { direction: -1, format: 'MMM yyyy' }).setOption('vAxis', { format: '$#,##0', minValue: 0 }).setOption('width', 760).setOption('height', 300).build());
  s.protect().setDescription('The Money tab fills itself in').setWarningOnly(true);
}

function title_(s, h) {
  s.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold').setBackground('#8a1028').setFontColor('#ffffff');
  s.setFrozenRows(1);
}

function doGet(e) {
  if (e && e.parameter && e.parameter.a) return reviewPage_(String(e.parameter.a), String(e.parameter.k || ''));
  if (e && e.parameter && e.parameter.p) return payPage_(String(e.parameter.p), String(e.parameter.k || ''));
  return HtmlService.createHtmlOutputFromFile('Index').setTitle(shop_().name).addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

const rows_ = n => { const s = SpreadsheetApp.getActive().getSheetByName(n), l = s.getLastRow(); return l < 2 ? [] : s.getRange(2, 1, l - 1, s.getLastColumn()).getValues(); };

/** Times and dates are read however staff type them: 9am, 9:00 AM, 13:00, Sundays, Jan 12, 2027. */
function min_(v) {
  if (v instanceof Date) { const p = Utilities.formatDate(v, 'America/Toronto', 'HH:mm').split(':'); return p[0] * 60 + +p[1]; }
  const m = String(v).match(/(\d{1,2})(?:[:.](\d{2}))?\s*([ap])?/i);
  if (!m) return null;
  const h = m[3] ? m[1] % 12 + (/p/i.test(m[3]) ? 12 : 0) : +m[1];
  return h > 23 ? null : h * 60 + +(m[2] || 0);
}
function time_(v) { const m = min_(v); return m == null ? '' : ((Math.floor(m / 60) + 11) % 12 + 1) + ':' + ('0' + m % 60).slice(-2) + (m < 720 ? ' AM' : ' PM'); }
function day_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'America/Toronto', 'yyyy-MM-dd');
  const t = String(v).trim(), w = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].find(d => t.toLowerCase().replace(/^every\s+/, '').indexOf(d.slice(0, 3).toLowerCase()) === 0 && !/\d/.test(t));
  if (w || /^\d{4}-\d\d-\d\d$/.test(t)) return w || t;
  const d = t ? new Date(t) : null;
  return d && !isNaN(d) ? Utilities.formatDate(d, 'America/Toronto', 'yyyy-MM-dd') : t;
}
const now_ = f => Utilities.formatDate(new Date(), 'America/Toronto', f);
const near_ = (a, b) => { a = min_(a); b = min_(b); return a != null && b != null && Math.abs(a - b) < LONG; };

/** Why a time is not free, or ''. */
function clash_(data, date, time) {
  const wd = Utilities.formatDate(Utilities.parseDate(date + ' 12:00 PM', 'America/Toronto', 'yyyy-MM-dd h:mm a'), 'America/Toronto', 'EEEE');
  if (data.taken.some(x => x.d === date && near_(x.t, time))) return 'booked';
  if (data.closed.some(x => (x.day === date || x.day === wd) && (!x.time || near_(x.time, time)))) return 'closed';
  return data.events.some(x => x.date === date && near_(x.time, time)) ? 'event' : '';
}

function settings_() { const o = {}; rows_('Settings').forEach(r => o[r[0]] = String(r[1]).trim()); return o; }
const trial_ = set => /^TESTERS?$/i.test(String(set['Test mode'] || '').trim()); // friends and family trying it out: they get their own emails
const shop_ = set => { set = set || settings_(); return { name: set['App name'] || 'Hawan & Hall', addr: set['Address'] || '' }; };
const testing_ = set => String(set['Test mode'] || '').toUpperCase() !== 'OFF';

/** What the app may show to anyone: no names or contact details. */
function getData() {
  const c = CacheService.getScriptCache(), old = c.get('data');
  if (old) return JSON.parse(old);
  const d = data_();
  try { c.put('data', JSON.stringify(d), 20); } catch (e) { console.warn('Not kept: ' + e); }
  return d;
}
const changed_ = () => CacheService.getScriptCache().remove('data'); // after a booking or a decision, the next look is fresh
function data_() {
  const set = settings_(), today = now_('yyyy-MM-dd'), mins = min_(now_('HH:mm'));
  return {
    slots: (set['Booking times'] || '').split(',').map(time_).filter(String),
    fee: (set['Donation amount'] || '').replace(/[^\d.]/g, '') || '250',
    interac: EMAIL.test(set['Interac email'] || '') ? set['Interac email'] : '',
    test: testing_(set),
    phone: set['Contact phone'] || '',
    email: set['Contact email'] || '',
    gate: !!codes_(set).member,
    brand: shop_(set).name,
    addr: shop_(set).addr,
    cap: Math.floor(+set['Hall capacity']) || 0,
    months: Math.min(36, Math.floor(+set['Book ahead (months)']) || 12),
    events: rows_('Events').filter(r => r[0] && r[1]).map(r => ({ name: String(r[0]).trim(), date: day_(r[1]), time: time_(r[2]), about: String(r[3] || '') }))
      .filter(e => e.date > today || (e.date === today && (min_(e.time) == null || min_(e.time) > mins))),
    closed: rows_('Closed times').filter(r => r[0]).map(r => ({ day: day_(r[0]), time: time_(r[1]), why: String(r[2] || '') })),
    taken: rows_('Bookings').filter(r => r[4] && r[2] !== 'Event' && ['Cancelled', 'Declined'].indexOf(r[18]) < 0).map(r => ({ d: day_(r[4]), t: time_(r[5]) })).filter(x => x.d >= today)
  };
}

/** The mantra book. It is the same for everyone and is kept in the Gutka file. */
function getBook() { return HtmlService.createTemplateFromFile('Gutka').getRawContent(); }

/** A member's own bookings. Needs both the booking number and the email used. */
function getStatus(list) {
  const out = {}, rows = rows_('Bookings');
  (Array.isArray(list) ? list : []).slice(0, 30).forEach(q => { const r = mine_(rows, q && q.id, q && q.email); if (r) out[r[0]] = card_(r); });
  return out;
}
const mine_ = (rows, id, email) => rows.find(r => r[0] && r[0] === String(id).trim().toUpperCase() && String(r[9]).toLowerCase() === String(email).trim().toLowerCase());
const card_ = r => ({ id: r[0], kind: r[2], title: String(r[3]), date: day_(r[4]), time: time_(r[5]), place: String(r[6]), people: r[12], said: !!r[21], tk: r[2] === 'Event' && r[18] === 'Confirmed' ? ticket_(r[0]) : '', came: +r[25] || 0, pay: r[2] === 'Event' ? '' : String(r[26] || 'Interac'), paid: r[16] === true,
  status: r[18] === 'Confirmed' ? (r[2] === 'Event' ? 'Registered' : 'Confirmed') + (r[17] ? ', with ' + r[17] : '') : r[18] === 'Requested' ? 'Waiting to be confirmed' : r[18] === 'Awaiting payment' ? 'Approved, payment needed' : r[18] === 'Payment to check' ? 'Payment being checked' : String(r[18]) });

/** "Payment done", pressed by the member in the app or from their email. It only asks the approver to check; it confirms nothing. */
function donationSent(id, email) { const rows = rows_('Bookings'); return paid_(rows, mine_(rows, id, email)); }
function paymentDone(id, key) { const rows = rows_('Bookings'); return paid_(rows, rows.find(r => r[0] === String(id) && String(key).length > 20 && r[22] === key)); }
function paid_(rows, r) {
  if (!r) return false;
  if (r[18] === 'Payment to check' || r[18] === 'Confirmed') return true;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return false;
  const row = rows.indexOf(r) + 2, s = SpreadsheetApp.getActive().getSheetByName('Bookings');
  try {
    if (s.getRange(row, 1).getValues()[0][0] !== r[0] || s.getRange(row, 19).getValues()[0][0] !== 'Awaiting payment') return false;
    s.getRange(row, 22).setValue(new Date());
    s.getRange(row, 19).setValue('Payment to check');
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  send_(row, 'check');
  return true;
}

function book(b) {
  if (!mayBook_(b && b.m, settings_())) return { ok: false, needCode: true, msg: 'Please enter the member code to book.' };
  const res = save_(b || {});
  if (res.row) {
    send_(res.row, b.kind === 'event' ? 'confirmed' : 'notice'); // an event registration gets its ticket straight away
    // If an earlier email to the person booking could not be sent (for example, the daily email limit), try it again now.
    const today = now_('yyyy-MM-dd');
    rows_('Bookings').map((r, i) => [r, i + 2]).filter(x => x[0][0] && day_(x[0][4]) >= today && x[1] !== res.row).map(x => [x[1], Object.assign(adminMail_() ? { Requested: 'notice', 'Payment to check': 'check' } : {}, { 'Awaiting payment': 'pay', Confirmed: 'confirmed' })[x[0][18]], String(x[0][19]).split(', ')]).filter(x => x[1] && x[2].indexOf(x[1]) < 0).slice(0, 3).forEach(x => send_(x[0], x[1]));
  }
  delete res.row;
  return res;
}

function save_(b) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, msg: 'We are very busy right now. Please try again.' };
  try {
    const cache = CacheService.getScriptCache(), rid = /^[\w-]{8,40}$/.test(b.rid || '') ? 'rid-' + b.rid : '', rows = rows_('Bookings');
    const before = rid && cache.get(rid);
    if (before) { const r = rows.find(r => r[0] === before); if (r) return { ok: true, id: before, card: card_(r), data: getData() }; }
    const t = (v, n) => { v = String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim().slice(0, n || 120); return /^[=+\-@]/.test(v) ? "'" + v : v; };
    const data = data_(), no = (m, step) => ({ ok: false, msg: m, step: step, data: data }), kind = { hawan: 'Hawan', hall: 'Hall', event: 'Event' }[b.kind];
    const email = t(b.email), phone = t(b.phone, 25), digits = phone.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''), people = +b.people, family = +b.family, today = now_('yyyy-MM-dd');
    if (!kind) return no('Please start the booking again.');
    if (!t(b.name) || !EMAIL.test(email) || digits.length !== 10 || (kind !== 'Event' && (!t(b.street) || !t(b.city) || !t(b.postal)))) return no('Some of your details are missing. Please check them.', 'you');
    if (!Number.isInteger(people) || !Number.isInteger(family) || people < 1 || people > 999 || family < 1 || family > people) return no('Please check the number of people.', 'who');
    const home = kind === 'Hawan' && b.place === 'home', payby = kind === 'Event' ? '' : PAYBY[b.payby] ? b.payby : 'Interac';
    if (data.cap && !home && people > data.cap) return no('We can hold up to ' + data.cap + ' people.', 'who');
    let date = String(b.date), time = String(b.time), what;
    const live = rows.filter(r => r[0] && ['Cancelled', 'Declined'].indexOf(r[18]) < 0 && day_(r[4]) >= today);
    const same = r => String(r[9]).toLowerCase() === email.toLowerCase() || String(r[8]).replace(/\D/g, '').slice(-10) === digits;
    if (kind === 'Event') {
      const e = data.events.find(e => e.name + '|' + e.date === b.ev);
      if (!e) return no('That event is no longer open.', 'ev');
      what = e.name; date = e.date; time = e.time;
      if (live.some(r => r[2] === 'Event' && String(r[3]) === what && day_(r[4]) === date && String(r[9]).toLowerCase() === email.toLowerCase())) return no('This email is already registered for this event.', 'you');
    } else {
      what = String(kind === 'Hall' ? b.occ : b.rite);
      if ((kind === 'Hall' ? OCCASIONS : RITES).indexOf(what) < 0) return no('Please choose one of the options.', kind === 'Hall' ? 'occ' : 'rite');
      const q = date.match(/^(\d{4})-(\d\d)-(\d\d)$/), real = q && new Date(Date.UTC(q[1], q[2] - 1, q[3])).toISOString().slice(0, 10) === date;
      const last = new Date(); last.setMonth(last.getMonth() + data.months);
      if (!real || date <= today || date > Utilities.formatDate(last, 'America/Toronto', 'yyyy-MM-dd') || data.slots.indexOf(time) < 0) return no('Please choose another date and time.', 'date');
      if (clash_(data, date, time)) return no('Someone just booked that time. Please choose another.', 'date');
    }
    if (live.filter(r => r[18] !== 'Confirmed' && same(r)).length >= 3) return no('You already have 3 bookings waiting to be confirmed. Please call us to make another.');
    const dayKey = (kind === 'Event' ? 'e-' : 'n-') + today, n = +(cache.get(dayKey) || 0);
    if (n >= (kind === 'Event' ? 300 : 40)) return no('Online booking is very busy today. Please call us.');
    const addr = kind === 'Event' ? '' : t([b.street, b.city, String(b.postal).toUpperCase()].map(x => t(x)).join(', '), 250), pref = ['Male', 'Female'].indexOf(b.pref) < 0 ? 'No preference' : b.pref;
    const props = PropertiesService.getScriptProperties(), s = SpreadsheetApp.getActive().getSheetByName('Bookings');
    const next = Math.max(1000, +props.getProperty('last') || 0, rows.reduce((m, r) => Math.max(m, +String(r[0]).replace(/\D/g, '') || 0), 0)) + 1, id = 'HH-' + next;
    const ymd = date.split('-').map(Number), row = s.getLastRow() + 1;
    if (row > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), 100);
    s.getRange(row, 1, 1, HEAD.length).setValues([[id, new Date(), kind, t(what), new Date(ymd[0], ymd[1] - 1, ymd[2], 12), time, home ? 'At home: ' + (t(b.haddr, 160).replace(/^'/, '') || addr) : 'At our hall', t(b.name), phone, email, addr, kind === 'Hawan' ? pref + (t(b.priest) ? ': ' + t(b.priest, 80).replace(/^'/, '') : '') : '', people, family, b.news === true ? 'Yes' : 'No', b.upd === true ? 'Yes' : 'No', false, '', kind === 'Event' ? 'Confirmed' : 'Requested', '', Utilities.getUuid(), '', Utilities.getUuid(), '', '', '', payby]]);
    s.getRange(row, 17).insertCheckboxes();
    SpreadsheetApp.flush();
    changed_();
    props.setProperty('last', next);
    if (rid) cache.put(rid, id, 21600);
    cache.put(dayKey, n + 1, 86400 / 4);
    return { ok: true, id: id, row: row, card: card_(s.getRange(row, 1, 1, HEAD.length).getValues()[0]), data: getData() };
  } finally { lock.releaseLock(); }
}

/* ---------- Emails ---------- */

/** Sends one kind of email for one booking row, once. In test mode it can only go to the test email. */
const adminMail_ = () => String(settings_()['Admin emails'] || '').trim().toUpperCase() === 'ON';
function send_(row, key) {
  if ((key === 'notice' || key === 'check') && !adminMail_()) return false; // admin works in the app; the person booking still gets their emails
  try {
    const s = SpreadsheetApp.getActive().getSheetByName('Bookings'), r = s.getRange(row, 1, 1, HEAD.length).getValues()[0], done = String(r[19]).split(', ').filter(String);
    if (!r[0] || done.indexOf(key) >= 0) return false;
    const set = settings_(), m = message_(r, key, set);
    if (!deliver_(key === 'notice' || key === 'check' ? (EMAIL.test(set['Approval email'] || '') ? set['Approval email'] : set['Contact email']) : String(r[9]), m[0], m[1], set, key === 'confirmed' ? ics_(r) : key === 'cancelled' && done.indexOf('confirmed') >= 0 ? ics_(r, true) : null, key === 'confirmed' && r[2] === 'Event' ? ticketPng_(ticket_(r[0])) : null)) return false;
    s.getRange(row, 20).setValue(done.concat(key).join(', '));
    return true;
  } catch (e) { console.error('Email ' + key + ' failed: ' + e); return false; }
}

function deliver_(to, subject, body, set, invite, ticket) {
  const test = testing_(set), intended = to;
  if (test && !trial_(set)) to = set['Test email'];
  if (!EMAIL.test(String(to || ''))) return false;
  const mail = { to: to, name: shop_(set).name, subject: (test ? '[TEST] ' : '') + subject, htmlBody:
    body.replace('<!--test-->', () => test ? '<tr><td style="background:#fff6dc;padding:10px 20px;font:14px/1.5 Arial,sans-serif;color:#4a1c22;word-break:break-word">' + (trial_(set) ? 'This is a test booking. Please do not send any money.' : 'Test mode. In the real app this would go to ' + h_(intended || 'the member') + '.') + '</td></tr>' : '') };
  if (invite) mail.attachments = [invite];
  if (ticket) mail.inlineImages = { ticket: ticket };
  MailApp.sendEmail(mail);
  return true;
}

const h_ = v => String(v == null ? '' : v).replace(/^'/, '').replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');

/* The one layout every email uses. Last rites get the same layout in quiet colours with a single lamp. */
// Pictures in the emails. The Settings tab can point to another folder (Picture address).
const PICTURES = 'https://eklavya2008.github.io/hawan-hall/img/';
const FILE = { light: 'light.gif', fire: 'fire.gif', lit: 'lit.jpg', strip: 'strip.jpg', flower: 'flower.png', calm: 'calm.jpg' };
let picBase = '';
const pic_ = k => (picBase || PICTURES) + FILE[k];
const SERIF = "Georgia,'Times New Roman',serif", SANS = 'Arial,Helvetica,sans-serif';
const BRIGHT = { page: '#ffe9c4', paper: '#fffaf0', band: '#8a1028', gold: '#f2bd45', soft: '#ffe6b0', head: '#8a1028', text: '#4a1c22', strong: '#3a0d17', label: '#9a5a12', line: '#f3dfb4', edge: '2px solid #f2bd45', btn: '#c7420a', pay: '#fff0c9', payEdge: '2px dashed #c7420a', small: '#8a6a55', hi: '\u0928\u092e\u0938\u094d\u0924\u0947' };
const CALM = { calm: true, page: '#e9e7e3', paper: '#fbfaf7', band: '#2a3040', gold: '#e9dcc0', soft: '#d5d3cf', head: '#2a3040', text: '#33384a', strong: '#23283a', label: '#6b6b70', line: '#e6e2d9', edge: '1px solid #d8d4cb', btn: '#2a3040', pay: '#f1efe9', payEdge: '1px solid #d8d4cb', small: '#6b6b70', hi: '\u0950 \u0936\u093e\u0928\u094d\u0924\u093f\u0903' };
const TABLE = '<table role="presentation" cellpadding="0" cellspacing="0" border="0" ';

function layout_(c, title, peek, body, set) {
  // The height limits keep a missing picture from leaving a screen-high gap in Apple Mail when pictures are turned off.
  const img = (k, alt) => '<img src="' + pic_(k) + '" width="600" alt="' + alt + '" style="display:block;width:100%;height:auto;max-height:' + ({ strip: 28, calm: 220 }[k] || 330) + 'px;border:0;font:14px Arial,sans-serif;color:' + (k === 'calm' ? '#33384a' : '#ffffff') + '">', strip = c.calm ? '' : '<tr><td>' + img('strip', '') + '</td></tr>';
  // The endless fire sits behind; the picture on top shows the kund being lit, then opens onto it. Older Outlook gets one still picture.
  const hero = c.calm ? '<tr><td>' + img('calm', 'A single lamp') + '</td></tr>'
    : '<tr><td bgcolor="#f7861f" background="' + pic_('fire') + '" style="background-color:#f7861f;background-image:url(\'' + pic_('fire') + '\');background-position:0 0;background-repeat:no-repeat;background-size:100% 100%"><!--[if mso]>' + img('lit', 'A havan fire') + '<![endif]--><!--[if !mso]><!-->' + img('light', 'A havan fire among diyas and marigold garlands') + '<!--<![endif]--></td></tr>';
  const foot = (t, s) => '<p style="margin:0 0 ' + s + '">' + t + '</p>';
  return '<div style="display:none;max-height:0;overflow:hidden">' + peek + '</div>' + TABLE + 'width="100%" style="background:' + c.page + '"><tr><td align="center">' + TABLE + 'width="600" style="width:100%;max-width:600px;background:' + c.paper + '"><!--test-->' + hero + strip +
    '<tr><td align="center" style="background:' + c.band + ';padding:20px 24px 26px"><p style="margin:0 0 4px;font:20px/1.4 ' + SERIF + ';color:' + c.gold + '">' + c.hi + '</p><p style="margin:0;font:bold 30px/1.2 ' + SERIF + ';color:#ffffff">' + title + '</p></td></tr>' +
    '<tr><td style="padding:28px 26px 10px">' + body + '</td></tr>' + strip +
    '<tr><td align="center" style="background:' + c.band + ';padding:24px 24px 28px"><p style="margin:0 0 6px;font:bold 22px/1.4 ' + SERIF + ';color:' + c.gold + '">\u0938\u0930\u094d\u0935\u0947 \u092d\u0935\u0928\u094d\u0924\u0941 \u0938\u0941\u0916\u093f\u0928\u0903</p><p style="margin:0 0 14px;font:italic 15px/1.5 ' + SERIF + ';color:' + c.soft + '">May everyone be happy</p><p style="margin:0;font:14px/1.7 ' + SANS + ';color:' + c.soft + '">' + h_(shop_(set).name) + '<br>' + (shop_(set).addr ? h_(shop_(set).addr) + '<br>' : '') + '' + h_(set['Contact phone']) + '<br><a href="mailto:' + h_(set['Contact email']) + '" style="color:' + c.soft + '">' + h_(set['Contact email']) + '</a></p></td></tr></table></td></tr></table>';
}

function message_(r, key, set) {
  picBase = /^https:\/\/[\w.\/~-]+\/$/.test(set['Picture address'] || '') ? set['Picture address'] : '';
  const c = r[3] === 'Antyeshti' ? CALM : BRIGHT;
  const p = (t, e) => '<p style="margin:0 0 14px;font:17px/1.6 ' + SANS + ';color:' + c.text + ';word-break:break-word;' + (e || '') + '">' + t + '</p>', mid = t => p(t, 'text-align:center;');
  const head = t => '<p style="margin:26px 0 10px;font:bold 21px/1.3 ' + SERIF + ';color:' + c.head + '">' + t + '</p>';
  const li = a => TABLE + '>' + a.map(x => '<tr><td style="padding:6px 12px 6px 0">' + (c.calm ? '&bull;' : '<img src="' + pic_('flower') + '" width="22" height="22" alt="" style="display:block;border:0">') + '</td><td style="font:16px/1.4 ' + SANS + ';color:' + c.text + ';padding:6px 0">' + x + '</td></tr>').join('') + '</table>';
  const card = a => TABLE + 'width="100%" style="background:#ffffff;border:' + c.edge + ';border-radius:12px;margin:22px 0"><tr><td style="padding:8px 20px">' + TABLE + 'width="100%">' + a.map((x, i) => { const t = 'padding:11px 0;vertical-align:top;' + (i ? 'border-top:1px solid ' + c.line + ';' : ''); return '<tr><td width="34%" style="' + t + 'font:15px/1.4 ' + SANS + ';color:' + c.label + '">' + x[0] + '</td><td style="' + t + 'font:bold 16px/1.4 ' + SANS + ';color:' + c.strong + ';word-break:break-word">' + x[1] + '</td></tr>'; }).join('') + '</table></td></tr></table>';
  const btn = (u, t) => TABLE + 'align="center" style="margin:22px auto"><tr><td bgcolor="' + c.btn + '" style="background:' + c.btn + ';border-radius:10px"><a href="' + h_(u) + '" style="display:inline-block;padding:16px 34px;font:bold 18px ' + SANS + ';color:#ffffff;text-decoration:none">' + t + '</a></td></tr></table>';
  const what = h_(r[3]) + (r[2] === 'Hawan' && r[3] !== 'General hawan' ? ' Sanskar' : ''), plain = String(r[3]), full = h_(r[7]), who = String(r[7]).replace(/^'/, '');
  const day = r[4] instanceof Date ? Utilities.formatDate(r[4], 'America/Toronto', 'EEEE, MMMM d, yyyy') : h_(r[4]), fee = '$' + h_((set['Donation amount'] || '').replace(/[^\d.]/g, '') || '250');
  const info = [[{ Hawan: 'Ceremony', Hall: 'Hall booking', Event: 'Event' }[r[2]] || 'Booking', what], ['Date', day], ['Time', h_(time_(r[5]))], ['Place', h_(r[6])], ['Booking', h_(r[0])]], sum = card(info);
  const hi = p((c.calm ? '' : 'Namaste ') + h_(who.split(' ')[0]) + ' ji,'), sorry = c.calm ? p('We are sorry for your loss. We are here to help you and your family.') : '';
  const bye = p('Questions? Call <b>' + h_(set['Contact phone']) + '</b> or email <b>' + h_(set['Contact email']) + '</b>.') + p((c.calm ? 'With our prayers' : 'With blessings') + ',<br><b>' + h_(shop_(set).name) + '</b>');
  const prep = r[2] !== 'Hawan' || c.calm ? '' : (String(r[6]).indexOf('At home') === 0
    ? head('Please arrange at home') + li(['Bed sheets', 'Bowls (katori), 4 to 6', 'Spoons, 4 to 6', 'Lota', 'Jyoti', 'Thali with 1 fruit, 4 coins, a coconut, rice and flowers'])
    : head('Please bring with you') + li(['Prasad', 'Ghee'])) + head('What will happen') + p('A yajna with special ahutis will be performed.');
  const pay = TABLE + 'width="100%" style="background:' + c.pay + ';border:' + c.payEdge + ';border-radius:12px;margin:22px 0"><tr><td align="center" style="padding:20px"><p style="margin:0;font:15px ' + SANS + ';color:' + c.label + '">Interac e-Transfer</p><p style="margin:4px 0 10px;font:bold 46px/1.1 ' + SERIF + ';color:' + c.head + '">' + fee + '</p><p style="margin:0;font:16px/1.7 ' + SANS + ';color:' + c.text + ';word-break:break-word">Send to <b>' + (h_(set['Interac email'])) + '</b><br>Message <b>' + h_(r[0]) + '</b><br>Send from ' + h_(r[9]) + '</p></td></tr></table>';
  // Until an Interac email is in the Settings tab, nobody is shown payment details, only the button.
  const ready = EMAIL.test(set['Interac email'] || ''), event = r[2] === 'Event', n = +r[12] || 1, off = off_(r), owe = off && r[16] !== true;
  const envelope = TABLE + 'width="100%" style="background:' + c.pay + ';border:' + c.payEdge + ';border-radius:12px;margin:22px 0"><tr><td align="center" style="padding:20px"><p style="margin:0;font:15px ' + SANS + ';color:' + c.label + '">Donation, ' + (r[26] === 'Cash' ? 'in cash' : 'by cheque') + ' at the event</p><p style="margin:4px 0 10px;font:bold 46px/1.1 ' + SERIF + ';color:' + c.head + '">' + fee + '</p><p style="margin:0;font:16px/1.7 ' + SANS + ';color:' + c.text + ';word-break:break-word">Please bring it in a <b>white envelope</b><br>with your <b>full name</b> written on it.</p></td></tr></table>';
  const pass = TABLE + 'width="100%" style="background:#ffffff;border:' + c.edge + ';border-radius:12px;margin:22px 0"><tr><td align="center" style="padding:22px 20px"><p style="margin:0 0 4px;font:bold 22px/1.3 ' + SERIF + ';color:' + c.head + '">Your ticket</p><p style="margin:0 0 12px;font:16px/1.4 ' + SANS + ';color:' + c.text + '">For ' + n + (n === 1 ? ' person' : ' people') + '</p><img src="cid:ticket" width="240" height="240" alt="Ticket ' + (event ? ticket_(r[0]) : '') + '" style="display:block;width:240px;height:240px;border:0"><p style="margin:10px 0 0;font:15px/1.4 ' + SANS + ';color:' + c.label + '">' + (event ? ticket_(r[0]) : '') + '</p></td></tr></table>';
  // subject, heading, inbox preview line, body
  const m = {
    notice: () => ['Please confirm: ' + plain + ', ' + who, 'New booking to confirm', full + ', ' + day, p('A new booking needs your confirmation.') + card(info.concat([['Name', full], ['Phone', h_(r[8])], ['Email', h_(r[9])], ['People', h_(r[12])], ['Payment', h_(PAYBY[r[26]] || PAYBY.Interac)]], r[11] ? [['Priest preference', h_(r[11])]] : [])) + btn(reviewUrl_(r), 'Review and confirm') + p('This time is held for them until you decide. ' + (off ? 'Once you confirm, they are emailed the confirmation. They will pay at the event.' : 'Once you confirm, they are emailed how to pay.'))],
    pay: () => ['Please complete your payment: ' + plain, 'Your booking is approved', ready ? 'Please send your ' + fee + ' donation to complete it.' : 'One last step is left.', hi + sorry + (ready ? p('Your booking is approved. One last step: please send your ' + fee + ' donation.') + pay : p('Your booking is approved. One last step is left: the payment.')) + (testing_(set) && ready ? mid('<b>This is a test. Please do not send any money.</b>') : '') + mid(ready ? 'After you have sent it, press this button so we know to check.' : 'Payment details will be added here soon. For now, press this button to continue.') + btn(payUrl_(r), 'Payment done') + sum + p('Your booking is final once we have received your payment. We will email you then.') + bye],
    check: () => ['Check payment: ' + plain + ', ' + who, 'Has the payment arrived?', full + (ready ? ' says they have sent ' + fee + '.' : ' pressed Payment done.'), (ready ? p('<b>' + full + '</b> says they have sent the ' + fee + ' donation. Please check that it has arrived.') + p('Look for an Interac e-Transfer of <b>' + fee + '</b> from ' + h_(r[9]) + ' with the message <b>' + h_(r[0]) + '</b>.') : p('<b>' + full + '</b> pressed Payment done. Open the booking to confirm it.')) + btn(reviewUrl_(r), 'Payment received, or cancel') + sum + p('Not there yet? You can wait and open this same email again later.')],
    confirmed: () => event ? ['Your ticket: ' + plain, 'You are registered', 'Show the code in this email at the door.', hi + p('You are registered for <b>' + what + '</b>. Please show this code at the door, on your phone or printed.') + pass + sum + btn(gcal_(r), 'Add to Google Calendar') + p('Coming with fewer people, or not able to come? Please let us know.') + bye] : ['Booking confirmed: ' + plain, 'Your booking is confirmed', day + ', ' + h_(time_(r[5])), hi + sorry + (owe ? p('Your booking is confirmed. Please bring your donation to the event.') + envelope : p('Your ' + money_s(r[23], fee) + ' donation has arrived, thank you. Your booking is now final.')) + card(info.concat(r[17] ? [['Priest', h_(r[17])]] : [])) + btn(gcal_(r), 'Add to Google Calendar') + p('Using another calendar? Open the attached invite. It also sets reminders for a week before, the day before and that morning.', 'text-align:center;font-size:15px;') + prep + '<div style="height:12px"></div>' + bye + (owe ? '' : p('This confirms your payment. It is not an official donation receipt for income tax.', 'font-size:13px;color:' + c.small + ';'))],
    declined: () => ['About your booking request: ' + plain, 'About your booking request', 'We are unable to confirm this booking.', hi + sorry + p('We are sorry, but we are unable to confirm this booking.') + sum + p('Please contact us if you have sent your donation or would like another date.') + bye],
    cancelled: () => ['Booking cancelled: ' + plain, 'Your booking is cancelled', day + ', ' + h_(time_(r[5])), hi + p(event ? 'Your registration has been cancelled, and the ticket no longer works.' : 'This booking has been cancelled.') + sum + (event ? '' : p('Please contact us with any questions about your donation.')) + bye]
  }[key]();
  return [m[0], layout_(c, m[1], m[2], m[3], set)];
}

/* ---------- Calendar ---------- */

function span_(r) { const a = Utilities.parseDate(day_(r[4]) + ' ' + (time_(r[5]) || '9:00 AM'), 'America/Toronto', 'yyyy-MM-dd h:mm a'); return [a, new Date(a.getTime() + LONG * 60000)].map(d => Utilities.formatDate(d, 'UTC', "yyyyMMdd'T'HHmmss'Z'")); }
const place_ = r => String(r[6]).indexOf('At home: ') === 0 ? String(r[6]).slice(9) : (shop_().addr || shop_().name);
const name_ = r => r[3] + ' (' + (r[2] === 'Event' ? 'event' : r[2] === 'Hall' ? 'hall booking' : 'hawan') + '), ' + shop_().name;

function gcal_(r) {
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(name_(r)) + '&dates=' + span_(r).join('/') + '&location=' + encodeURIComponent(place_(r)) + '&details=' + encodeURIComponent('Booking number ' + r[0]);
}

function ics_(r, cancel) {
  const t = v => String(v).replace(/\\/g, '\\\\').replace(/[,;]/g, '\\$&').replace(/\r?\n/g, ' '), d = span_(r);
  const alarm = x => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + t(name_(r)), 'TRIGGER:-' + x, 'END:VALARM'];
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hawan Hall//Bookings//EN', 'METHOD:' + (cancel ? 'CANCEL' : 'PUBLISH'), 'BEGIN:VEVENT', 'UID:' + r[0] + '-' + String(r[20]).slice(0, 8) + '@hawanhall', 'SEQUENCE:' + (cancel ? 1 : 0), 'DTSTAMP:' + Utilities.formatDate(new Date(), 'UTC', "yyyyMMdd'T'HHmmss'Z'"), 'DTSTART:' + d[0], 'DTEND:' + d[1], 'SUMMARY:' + t(name_(r)), 'LOCATION:' + t(place_(r)), 'DESCRIPTION:' + t('Booking number ' + r[0]), 'STATUS:' + (cancel ? 'CANCELLED' : 'CONFIRMED')]
    .concat(cancel ? [] : [].concat(alarm('P7D'), alarm('P1D'), alarm('PT3H')), ['END:VEVENT', 'END:VCALENDAR']);
  const fold = l => { let o = ''; while (l.length > 70) { o += l.slice(0, 70) + '\r\n '; l = l.slice(70); } return o + l; };
  return Utilities.newBlob(lines.map(fold).join('\r\n') + '\r\n', 'text/calendar', 'booking.ics');
}

/* ---------- Confirming a booking, from the link in the email ---------- */

function reviewUrl_(r) { return ScriptApp.getService().getUrl() + '?a=' + encodeURIComponent(r[0]) + '&k=' + encodeURIComponent(r[20]); }

function payUrl_(r) { return ScriptApp.getService().getUrl() + '?p=' + encodeURIComponent(r[0]) + '&k=' + encodeURIComponent(r[22]); }

function find_(id, key) {
  const rows = rows_('Bookings'), i = rows.findIndex(r => r[0] === id);
  return i >= 0 && String(key).length > 20 && rows[i][20] === key ? { row: i + 2, r: rows[i] } : null;
}

/** action: approve or decline a request; then received (payment) or cancel. */
function decide(id, key, action, priest, amount) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, msg: 'Please try again in a moment.' };
  let row, mail, had;
  try {
    const f = find_(String(id), String(key));
    if (!f) return { ok: false, msg: 'This link is not valid.' };
    const now = f.r[18], due = ['Awaiting payment', 'Payment to check'], off = off_(f.r), owe = off && f.r[16] !== true, act = { approve: [['Requested'], off ? 'Confirmed' : 'Awaiting payment', off ? 'confirmed' : 'pay'], decline: [['Requested'], 'Declined', 'declined'], received: [owe ? due.concat('Confirmed') : due, 'Confirmed', now === 'Confirmed' ? '' : 'confirmed'], cancel: [due.concat('Confirmed'), 'Cancelled', 'cancelled'], refunded: [f.r[16] === true ? ['Cancelled'] : [], 'Cancelled', ''] }[action];
    if (!act || act[0].indexOf(now) < 0) return { ok: false, msg: 'Nothing changed. This booking is now: ' + String(now).toLowerCase() + '. Please open the email again.' };
    const set = settings_();
    if (action === 'approve' && !off && !testing_(set) && !EMAIL.test(set['Interac email'] || '')) return { ok: false, msg: 'Please add your Interac email in the Settings tab of the sheet first, so they know where to pay.' };
    const paid = amount === undefined || amount === null || amount === '' ? +(set['Donation amount'] || '').replace(/[^\d.]/g, '') || 250 : Number(String(amount).replace(/[$,\s]/g, ''));
    if (action === 'received' && !(paid > 0 && paid <= 100000)) return { ok: false, msg: 'Please check the amount received.' };
    const s = SpreadsheetApp.getActive().getSheetByName('Bookings'), p = String(priest || '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, 80);
    row = f.row; mail = act[2]; had = f.r[16] === true;
    if (p && f.r[2] === 'Hawan' && (action === 'approve' || action === 'received')) s.getRange(row, 18).setValue(/^[=+\-@]/.test(p) ? "'" + p : p);
    if (action === 'received') { s.getRange(row, 17).setValue(true); s.getRange(row, 24, 1, 2).setValues([[Math.round(paid * 100) / 100, new Date()]]); }
    if (action === 'refunded') s.getRange(row, 17).setValue(false);
    s.getRange(row, 19).setValue(act[1]);
    SpreadsheetApp.flush();
    changed_();
  } finally { lock.releaseLock(); }
  if (action === 'refunded') return { ok: true, msg: 'Refund recorded. It no longer counts in the Money tab.' };
  if (!mail) return { ok: true, msg: 'Payment recorded, thank you. It now counts in the donations.' };
  const sent = send_(row, mail), done = { approve: 'Approved. ', decline: 'Declined. ', received: 'Payment recorded. The booking is on. ', cancel: 'Cancelled. The time is free again. ' }[action], after = had && action === 'cancel' ? ' If you send their money back, open the same email again and press Refund sent.' : '';
  return { ok: true, msg: done + (sent ? mail === 'confirmed' && action === 'approve' ? 'They have been emailed the confirmation and calendar invite.' : { approve: 'They have been emailed how to pay.', decline: 'They have been emailed.', received: 'They have been emailed the confirmation and calendar invite.', cancel: 'They have been emailed.' }[action] : 'The email could not be sent, so please contact them yourself.') + after };
}

const money_s = (v, fee) => v > 0 ? '$' + (v % 1 ? Number(v).toFixed(2) : v) : fee;
const js_ = v => JSON.stringify(String(v)).replace(/</g, '\\u003c');
const list_ = li => '<dl>' + li.map(x => '<div><dt>' + x[0] + '</dt><dd>' + h_(x[1]) + '</dd></div>').join('') + '</dl>';
const when_ = r => Utilities.formatDate(r[4], 'America/Toronto', 'EEEE, MMMM d, yyyy');

function reviewPage_(id, key) {
  const f = find_(id, key), set = settings_(), fee = '$' + h_((set['Donation amount'] || '').replace(/[^\d.]/g, '') || '250');
  if (!f) return page_('Confirm booking', '<h1>This link is not valid</h1><p>Please open the latest email for this booking.</p>', set);
  const r = f.r, st = r[18], due = st === 'Awaiting payment' || st === 'Payment to check', on = day_(r[4]);
  const other = r[2] === 'Event' ? '' : clash_(Object.assign(data_(), { taken: rows_('Bookings').filter(x => x[0] !== r[0] && x[4] && x[2] !== 'Event' && ['Cancelled', 'Declined'].indexOf(x[18]) < 0).map(x => ({ d: day_(x[4]), t: time_(x[5]) })) }), on, time_(r[5]));
  const warn = st !== 'Requested' && !due ? '' : on < now_('yyyy-MM-dd') ? 'This date has already passed.' : other ? 'Please check: ' + { booked: 'another booking', closed: 'a closed time', event: 'one of our events' }[other] + ' is at the same time.' : '';
  const priest = r[2] === 'Hawan' && (st === 'Requested' || due) ? '<label for="p">Priest assigned (optional)</label><input id="p" maxlength="80" autocomplete="off" value="' + h_(r[17]) + '">' : '';
  const info = [['Booking', r[0]], ['For', r[3]], ['Date', when_(r)], ['Time', time_(r[5])], ['Place', r[6]], ['Name', r[7]], ['Phone', r[8]], ['Email', r[9]], ['People', r[12] + ' (' + r[13] + ' family)']].concat(r[2] === 'Event' ? [] : [['Payment method', PAYBY[r[26]] || PAYBY.Interac]], r[11] ? [['Priest preference', r[11]]] : [], r[17] && !priest ? [['Priest', r[17]]] : [], due || st === 'Confirmed' || (st === 'Cancelled' && r[16] === true) ? [['Payment', r[16] === true ? money_s(r[23], fee) + ' received' : off_(r) ? 'Not received yet. They pay at the event.' : r[21] ? 'They pressed "Payment done" ' + Utilities.formatDate(new Date(r[21]), 'America/Toronto', 'MMM d, h:mm a') : 'They have not pressed "Payment done" yet']] : []);
  const title = st === 'Requested' ? 'Confirm this booking?' : due ? 'Has the payment arrived?' : 'This booking is ' + h_(String(st).toLowerCase());
  const owe = off_(r) && r[16] !== true, acts = st === 'Requested' ? priest + '<p>' + (off_(r) ? 'They will be emailed that it is confirmed, and to bring ' + fee + (r[26] === 'Cash' ? ' in cash' : ' as a cheque') + ' to the event in a white envelope with their name on it.' : 'They will be emailed how to pay ' + fee + '.') + '</p><button onclick="go(\'approve\')">Confirm</button><button class="alt" onclick="go(\'decline\')">Decline</button>'
    : due ? (EMAIL.test(set['Interac email'] || '') ? '<p>Look for an Interac e-Transfer of ' + fee + ' from ' + h_(r[9]) + ' with the message ' + h_(r[0]) + '.</p>' : '<p>Press the button below to confirm the booking.</p>') + priest + '<label for="m">Amount received ($)</label><input id="m" inputmode="decimal" maxlength="10" autocomplete="off" value="' + fee.slice(1) + '"><button onclick="go(\'received\')">Payment received</button><p>Not there yet? Close this page and open the same email again later.</p><button class="alt" onclick="go(\'cancel\')">Cancel this booking</button>'
    : st === 'Confirmed' && owe ? '<p>When they pay at the event, record it here.</p><label for="m">Amount received ($)</label><input id="m" inputmode="decimal" maxlength="10" autocomplete="off" value="' + fee.slice(1) + '"><button onclick="go(\'received\')">Payment received</button><p>Cancelling frees this time and emails them.</p><button class="alt" onclick="go(\'cancel\')">Cancel this booking</button>'
    : st === 'Confirmed' ? '<p>Cancelling frees this time and emails them.</p><button class="alt" onclick="go(\'cancel\')">Cancel this booking</button>'
    : st === 'Cancelled' && r[16] === true ? '<p>They had paid ' + money_s(r[23], fee) + '. If you sent it back, press this so the Money tab is right.</p><button onclick="go(\'refunded\')">Refund sent</button>' : '';
  return page_('Confirm booking', '<h1>' + title + '</h1>' + (warn ? '<p class="warn">' + warn + '</p>' : '') + list_(info) + '<div id="act">' + acts + '</div><p id="msg" role="status"></p><script>function go(a){var p=document.getElementById("p"),n=document.getElementById("m"),b=document.querySelectorAll("button"),m=document.getElementById("msg"),say=function(t){m.textContent=t;m.scrollIntoView({block:"center"})};if((a==="cancel"||a==="decline")&&window.sure!==a){window.sure=a;say("Press again to "+a+" this booking.");return}b.forEach(function(x){x.disabled=true});say("Saving\u2026");google.script.run.withSuccessHandler(function(r){if(r.ok){document.querySelectorAll("dt").forEach(function(x){if(x.textContent==="Payment")x.parentNode.remove()});document.getElementById("act").remove();document.querySelector("h1").textContent="Done"}else b.forEach(function(x){x.disabled=false});say(r.msg)}).withFailureHandler(function(){say("That did not go through. Please try again.");b.forEach(function(x){x.disabled=false})}).decide(' + js_(id) + ',' + js_(key) + ',a,p?p.value:"",n?n.value:"")}</script>', set);
}

/** Opened by the member from the "Payment done" button. Pressing the button on this page is what counts, so email scanners cannot trigger it. */
function payPage_(id, key) {
  const r = rows_('Bookings').find(r => r[0] === id && String(key).length > 20 && r[22] === key), set = settings_(), fee = '$' + h_((set['Donation amount'] || '').replace(/[^\d.]/g, '') || '250');
  if (!r) return page_('Payment', '<h1>This link is not valid</h1><p>Please open the latest email for this booking.</p>', set);
  const st = r[18], ready = EMAIL.test(set['Interac email'] || ''), info = list_([['Booking', r[0]], ['For', r[3]], ['Date', when_(r)], ['Time', time_(r[5])]].concat(st === 'Awaiting payment' && ready ? [['Amount', '$' + ((set['Donation amount'] || '').replace(/[^\d.]/g, '') || '250')], ['Send to', set['Interac email']], ['Message', r[0]]] : st === 'Confirmed' && r[16] === true ? [['Paid', '$' + (r[23] > 0 ? r[23] % 1 ? Number(r[23]).toFixed(2) : r[23] : fee.slice(1))]] : []));
  if (st !== 'Awaiting payment') return page_('Payment', '<h1>' + ({ 'Payment to check': 'Thank you', Confirmed: 'Your booking is confirmed', Requested: 'Waiting to be confirmed' }[st] || 'This booking is ' + h_(String(st).toLowerCase())) + '</h1>' + info + '<p>' + ({ 'Payment to check': 'We are checking your payment. We will email you once it arrives.', Confirmed: 'We have received your payment.', Requested: 'Please wait for us to approve your booking before you pay.' }[st] || 'Please contact us with any questions.') + '</p>', set);
  return page_('Payment', '<h1>' + (ready ? 'Have you sent your payment?' : 'Finish your booking') + '</h1>' + info + (!ready ? '<p>Payment details will be added here soon. For now, press the button to continue.</p>' : testing_(set) ? '<p>This is a test. Please do not send any money.</p>' : '') + '<div id="act"><button onclick="go()">Payment done</button></div><p id="msg" role="status"></p><script>function go(){var b=document.querySelector("button"),m=document.getElementById("msg");b.disabled=true;m.textContent="Saving\u2026";google.script.run.withSuccessHandler(function(ok){if(ok){document.getElementById("act").remove();document.querySelector("h1").textContent="Thank you";m.textContent="We will check your payment and email you once it arrives."}else{b.disabled=false;m.textContent="That did not go through. Please try again."}}).withFailureHandler(function(){b.disabled=false;m.textContent="That did not go through. Please try again."}).paymentDone(' + js_(id) + ',' + js_(key) + ')}</script>', set);
}

function page_(title, body, set) {
  return HtmlService.createHtmlOutput('<style>.top{background:#8a1028;border-bottom:4px solid #f2bd45;color:#fff;text-align:center;padding:16px;font:600 19px/1.3 Georgia,serif}.top small{display:block;font-weight:400;color:#f2bd45}*{box-sizing:border-box}body{margin:0;background:#fff6e3;color:#3a0d17;font:17px/1.5 system-ui,sans-serif}main{overflow-wrap:anywhere;max-width:520px;margin:0 auto;padding:28px 18px}h1{font:600 26px/1.2 Georgia,serif;margin:0 0 18px;color:#8a1028}dl{margin:0 0 20px;background:#fffdf8;border:1px solid #f1d9a6;border-radius:10px;padding:4px 16px}dl div{display:grid;grid-template-columns:120px minmax(0,1fr);gap:10px;padding:10px 0}dl div+div{border-top:1px solid #f1d9a6}dt{color:#7a4636}dd{margin:0;overflow-wrap:anywhere}label{font-weight:600}input{display:block;width:100%;min-height:50px;margin:6px 0 4px;padding:8px 12px;font:inherit;border:1px solid #d9b27a;border-radius:8px}button{display:block;width:100%;min-height:52px;margin-top:12px;font:600 17px system-ui;border-radius:8px;border:1px solid #c7420a;background:#c7420a;color:#fff;cursor:pointer}button.alt{background:none;color:#8a1f1f;border-color:#c9a3a0}button:disabled{opacity:.5}#msg{font-weight:600}.warn{background:#fadcd0;color:#8a1f1f;font-weight:600;padding:12px 16px;border-radius:8px;margin:0 0 18px}@media(max-width:400px){dl{padding:4px 12px}dl div{grid-template-columns:86px minmax(0,1fr)}}</style><div class="top">' + h_(shop_(set).name) + '<small>\u0938\u0930\u094d\u0935\u0947 \u092d\u0935\u0928\u094d\u0924\u0941 \u0938\u0941\u0916\u093f\u0928\u0903</small></div><main>' + (testing_(set) ? '<p style="background:#f2bd45;padding:8px 14px;margin:0 0 18px;border-radius:8px">Test mode</p>' : '') + body + '</main>').setTitle(title).addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

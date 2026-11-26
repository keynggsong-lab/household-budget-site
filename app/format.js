// format.js — money, dates and safe HTML for Maple. One job: turn numbers
// and dates into the strings the views show, and escape anything a person
// typed before it goes into the page.

export function money(n) {
  const v = Number(n) || 0;
  return (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function money0(n) {
  const v = Number(n) || 0;
  return (v < 0 ? '-$' : '$') + Math.abs(Math.round(v)).toLocaleString('en-US');
}

export function signed(n) {
  const v = Number(n) || 0;
  return (v < 0 ? '−' : '+') + money(Math.abs(v));
}

export function pct(n) {
  return Math.round((Number(n) || 0) * 100) + '%';
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Month keys are "2026-11". ymKey builds one; ymParts reads one back.
export function ymKey(year, monthIndex) {
  return year + '-' + String(monthIndex + 1).padStart(2, '0');
}
export function ymParts(ym) {
  const [y, m] = ym.split('-').map(Number);
  return { year: y, monthIndex: m - 1 };
}
export function ymLabel(ym) {
  const { year, monthIndex } = ymParts(ym);
  return MONTHS[monthIndex] + ' ' + year;
}
export function ymShort(ym) {
  const { year, monthIndex } = ymParts(ym);
  return MONTHS_SHORT[monthIndex] + ' ’' + String(year).slice(2);
}
export function shiftMonth(ym, delta) {
  const { year, monthIndex } = ymParts(ym);
  const d = new Date(year, monthIndex + delta, 1);
  return ymKey(d.getFullYear(), d.getMonth());
}
export function todayYm() {
  const now = new Date();
  return ymKey(now.getFullYear(), now.getMonth());
}
export function dateLabel(iso) {
  const d = new Date(iso + 'T12:00:00');
  return MONTHS_SHORT[d.getMonth()] + ' ' + d.getDate();
}
export function weekdayLabel(iso) {
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(iso + 'T12:00:00').getDay()];
}

// Escape user-typed text before it is interpolated into HTML.
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

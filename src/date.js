// Local-date helpers. All "day" values are 'YYYY-MM-DD' strings in local time.

export const pad = (n) => String(n).padStart(2, '0');

export function dayStr(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseDay(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(s, n) {
  const d = parseDay(s);
  d.setDate(d.getDate() + n);
  return dayStr(d);
}

export function diffDays(from, to) {
  // whole days from `from` to `to` (both day strings)
  const a = parseDay(from), b = parseDay(to);
  return Math.round((b - a) / 86400000);
}

export const today = () => dayStr();

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEK_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEK_HI = ['Ravivaar', 'Somvaar', 'Mangalvaar', 'Budhvaar', 'Guruvaar', 'Shukravaar', 'Shanivaar'];

export function fmtDay(s, opts = {}) {
  if (!s) return '';
  const d = parseDay(s);
  const base = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  const withYear = opts.year || d.getFullYear() !== new Date().getFullYear();
  const y = withYear ? ` ${d.getFullYear()}` : '';
  const wd = opts.weekday ? `${WEEK_EN[d.getDay()]}, ` : '';
  return `${wd}${base}${y}`;
}

export function hindiWeekday(s = today()) {
  return WEEK_HI[parseDay(s).getDay()];
}

export function relDay(s, ref = today()) {
  const n = diffDays(ref, s);
  if (n === 0) return 'Aaj';
  if (n === 1) return 'Kal';
  if (n === -1) return 'Kal (beeta)';
  if (n > 1) return `${n} din baad`;
  return `${-n} din pehle`;
}

export function dueLabel(due, ref = today()) {
  const n = diffDays(ref, due);
  if (n < 0) return { text: `${-n} din late`, tone: 'late' };
  if (n === 0) return { text: 'Aaj due', tone: 'today' };
  if (n === 1) return { text: 'Kal due', tone: 'soon' };
  if (n <= 3) return { text: `${n} din baaki`, tone: 'soon' };
  return { text: `${n} din baaki`, tone: 'ok' };
}

export function fmtTime(hhmm) {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  const hh = h % 12 || 12;
  return `${hh}:${pad(m)} ${ap}`;
}

export function atDayTime(day, hhmm) {
  const d = parseDay(day);
  const [h, m] = (hhmm || '10:00').split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d;
}

export function monthDays(ref = today()) {
  const d = parseDay(ref);
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const out = [];
  for (let x = new Date(first); x.getMonth() === first.getMonth() && dayStr(x) <= ref; x.setDate(x.getDate() + 1)) out.push(dayStr(x));
  return out;
}

export function lastNDays(n, ref = today()) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) out.push(addDays(ref, -i));
  return out;
}

export function shortWeekday(s) {
  return WEEK_EN[parseDay(s).getDay()].slice(0, 2);
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

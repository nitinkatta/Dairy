// Schedules phone notifications for orders + daily nudges.
import { isNative, LocalNotifications } from './native.js';
import { getState } from './store.js';
import { say } from './ui.jsx';
import { addDays, atDayTime, diffDays, today, fmtDay, fmtTime } from './date.js';

const MAX = 400;

function hash32(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (Math.abs(h) % 800000000) + 1000;
}

export function defaultReminders(settings) {
  return (settings.defaultReminderDays || [2, 1, 0]).map((d) => ({
    id: 'r' + d,
    kind: 'before',
    days: d,
    time: settings.reminderTime || '10:00',
    on: true,
  }));
}

export function reminderFireTime(order, r) {
  if (!order.dueDate) return null;
  if (r.kind === 'at') return r.day ? atDayTime(r.day, r.time) : null;
  return atDayTime(addDays(order.dueDate, -(Number(r.days) || 0)), r.time);
}

export function reminderLabel(r) {
  if (r.kind === 'at') return `Fixed: ${fmtDay(r.day)}`;
  const d = Number(r.days) || 0;
  return d === 0 ? 'Due ke din' : d === 1 ? '1 din pehle' : `${d} din pehle`;
}

function orderNotif(o, r, at) {
  const fireDay = `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`;
  const n = diffDays(fireDay, o.dueDate);
  const when = n <= 0 ? (n === 0 ? 'Aaj due' : `${-n} din late`) : n === 1 ? 'Kal due' : `${n} din mein due`;
  const tail =
    o.status === 'new'
      ? '⚠️ Abhi karigar ko nahi diya'
      : o.status === 'placed'
      ? `Karigar: ${o.karigar || '—'}`
      : o.status === 'ready'
      ? '✅ Ready hai — deliver karo'
      : '';
  const what = [o.material, (o.details || '').split('\n')[0].slice(0, 60)].filter(Boolean).join(' · ');
  return {
    id: hash32(o.id + ':' + r.id),
    channelId: 'orders',
    title: `📦 ${when}: ${o.party || 'Order'}`,
    body: [what, tail].filter(Boolean).join('\n'),
    largeBody: [what, tail, `Due: ${fmtDay(o.dueDate, { weekday: true })}`].filter(Boolean).join('\n'),
    schedule: { at, allowWhileIdle: true },
    extra: { kind: 'order', orderId: o.id },
    smallIcon: 'ic_stat_p40',
  };
}

export function buildNotifications(s = getState(), now = new Date()) {
  const out = [];
  for (const o of s.orders) {
    if (o.status === 'delivered' || !o.dueDate) continue;
    for (const r of o.reminders || []) {
      if (r.on === false) continue;
      const at = reminderFireTime(o, r);
      if (!at || at <= now) continue;
      out.push(orderNotif(o, r, at));
    }
  }

  // Morning summary for the next 7 days
  const st = s.settings;
  if (st.morning && st.morning.on) {
    for (let i = 0; i < 7; i++) {
      const d = addDays(today(), i);
      const at = atDayTime(d, st.morning.time);
      if (at <= now) continue;
      const act = s.orders.filter((o) => o.status !== 'delivered' && o.dueDate);
      const late = act.filter((o) => o.dueDate < d).length;
      const due = act.filter((o) => o.dueDate === d).length;
      const soon = act.filter((o) => o.dueDate > d && o.dueDate <= addDays(d, 3)).length;
      const notPlaced = act.filter((o) => o.status === 'new').length;
      const parts = [];
      if (late) parts.push(`${late} late`);
      if (due) parts.push(`${due} aaj due`);
      if (soon) parts.push(`${soon} agle 3 din mein`);
      if (notPlaced) parts.push(`${notPlaced} karigar ko dena baaki`);
      const names = act
        .filter((o) => o.dueDate <= addDays(d, 1))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 4)
        .map((o) => `• ${o.party} (${o.dueDate < d ? 'late' : o.dueDate === d ? 'aaj' : 'kal'})`);
      const body = parts.length ? `Orders: ${parts.join(' · ')}` : 'Koi order pressure nahi. Aaj ke kaam dekh lo 🙂';
      out.push({
        id: 910000 + i,
        channelId: 'daily',
        title: '☀️ Aaj ka plan — Project 40',
        body,
        largeBody: names.length ? `${body}\n${names.join('\n')}` : body,
        schedule: { at, allowWhileIdle: true },
        extra: { kind: 'morning' },
        smallIcon: 'ic_stat_p40',
      });
    }
  }
  if (st.night && st.night.on) {
    for (let i = 0; i < 7; i++) {
      const d = addDays(today(), i);
      const at = atDayTime(d, st.night.time);
      if (at <= now) continue;
      out.push({
        id: 920000 + i,
        channelId: 'daily',
        title: '🌙 Din kaisa raha?',
        body: 'Habits tick karo aur 2 line journal likho.',
        schedule: { at, allowWhileIdle: true },
        extra: { kind: 'night' },
        smallIcon: 'ic_stat_p40',
      });
    }
  }
  out.sort((a, b) => a.schedule.at - b.schedule.at);
  return out.slice(0, MAX);
}

let busy = false;
let again = false;
let timer = null;

export function scheduleSoon() {
  clearTimeout(timer);
  timer = setTimeout(rescheduleAll, 1200);
}

export async function rescheduleAll() {
  if (!isNative) return;
  if (busy) { again = true; return; }
  busy = true;
  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return;
    const pending = await LocalNotifications.getPending();
    if (pending.notifications && pending.notifications.length) {
      await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
    }
    const list = buildNotifications();
    if (list.length) await LocalNotifications.schedule({ notifications: list });
  } catch (e) {
    console.warn('reschedule failed', e);
  } finally {
    busy = false;
    if (again) { again = false; scheduleSoon(); }
  }
}

export async function notifPermission() {
  if (!isNative) return 'web';
  try {
    const p = await LocalNotifications.checkPermissions();
    return p.display;
  } catch {
    return 'unknown';
  }
}

export async function askNotifPermission() {
  if (!isNative) return 'web';
  try {
    const p = await LocalNotifications.requestPermissions();
    if (p.display === 'granted') await rescheduleAll();
    return p.display;
  } catch {
    return 'denied';
  }
}

export async function setupNotifications(onOpen) {
  if (!isNative) return;
  try {
    await LocalNotifications.createChannel({ id: 'orders', name: 'Order reminders', description: 'Customer order due reminders', importance: 5, visibility: 1, vibration: true, lights: true, lightColor: '#C9A45C' });
    await LocalNotifications.createChannel({ id: 'daily', name: 'Daily nudges', description: 'Subah ka plan, raat ka check-in', importance: 4, visibility: 1, vibration: true });
  } catch (e) {
    console.warn('channel', e);
  }
  LocalNotifications.addListener('localNotificationActionPerformed', (a) => {
    const ex = (a && a.notification && a.notification.extra) || {};
    onOpen(ex);
  });
}

export async function testNotification() {
  if (!isNative) {
    say('Notification sirf phone app (APK) mein aayega.');
    return;
  }
  const p = await askNotifPermission();
  if (p !== 'granted') {
    say('Notification permission nahi mili. Phone Settings → Apps → Project 40 → Notifications chalu karo.');
    return;
  }
  await LocalNotifications.schedule({
    notifications: [{ id: 999999, channelId: 'orders', title: '✅ Reminder test', body: 'Project 40 reminders kaam kar rahe hain.', schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true }, smallIcon: 'ic_stat_p40' }],
  });
}

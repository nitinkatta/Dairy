import { useEffect, useState } from 'preact/hooks';
import { useStore, update, exportAll, importAll } from '../store.js';
import { nav } from '../nav.js';
import { today, fmtTime } from '../date.js';
import { Header, Icon, Section, Field, Chip, toast, ask, say } from '../ui.jsx';
import { shareFile, pickTextFile, isNative, writeAutoBackup } from '../native.js';
import { testNotification, notifPermission, askNotifPermission, rescheduleAll, buildNotifications } from '../reminders.js';

export const THEMES = [
  { id: 'paper', name: 'Paper & Pine', sw: ['#F4EFE4', '#1F3A2E', '#B08D3C'] },
  { id: 'night', name: 'Raat', sw: ['#121614', '#E9E4D8', '#C9A45C'] },
  { id: 'gold', name: 'Sona', sw: ['#FFFBF2', '#3A2A12', '#C08A1E'] },
  { id: 'clean', name: 'Saaf safed', sw: ['#F6F7F6', '#1B1F1D', '#0F6E56'] },
];

function ListEditor({ items, onChange, placeholder }) {
  const [t, setT] = useState('');
  return (
    <div>
      <div class="chips wrap">
        {items.map((x, i) => (
          <span class="chip on removable">{x}<button onClick={() => onChange(items.filter((_, j) => j !== i))}><Icon name="x" size={13} /></button></span>
        ))}
      </div>
      <div class="row gap">
        <input class="inp" placeholder={placeholder} value={t} onInput={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && t.trim()) { onChange([...items, t.trim()]); setT(''); } }} />
        <button class="btn" onClick={() => { if (t.trim()) { onChange([...items, t.trim()]); setT(''); } }}>Add</button>
      </div>
    </div>
  );
}

export function Settings() {
  const s = useStore();
  const st = s.settings;
  const set = (k, v) => update((S) => (S.settings[k] = v));
  const [perm, setPerm] = useState('');
  const [pending, setPending] = useState(null);
  useEffect(() => { notifPermission().then(setPerm); setPending(buildNotifications().length); }, [s]);

  const backup = async () => {
    try {
      const json = await exportAll();
      await shareFile(`Project40-backup-${today()}.json`, json);
      update((S) => (S.settings.lastBackup = Date.now()));
    } catch (e) {
      say('Backup nahi bana: ' + (e.message || e));
    }
  };
  const restore = async () => {
    const txt = await pickTextFile();
    if (!txt) return;
    if (!(await ask('Backup se data wapas laana hai? Abhi ka data us backup se badal jayega.', 'Haan, wapas lao'))) return;
    try {
      await importAll(txt);
      await rescheduleAll();
      toast('Data wapas aa gaya ✅');
    } catch (e) {
      say('Restore nahi hua: ' + (e.message || e));
    }
  };
  const autoNow = async () => {
    const p = await writeAutoBackup(await exportAll());
    if (p) { update((S) => (S.settings.lastAutoBackup = Date.now())); toast('Phone ke Documents/Project40 mein save ✅'); }
    else toast('Auto-backup nahi ho paya');
  };

  return (
    <div class="page form">
      <Header title="Settings" sub="Apne hisaab se badlo" />

      <Section title="🎨 Look">
        <div class="themes">
          {THEMES.map((t) => (
            <button class={`theme ${st.theme === t.id ? 'on' : ''}`} onClick={() => set('theme', t.id)}>
              <span class="sw">{t.sw.map((c) => <i style={{ background: c }} />)}</span>
              <span>{t.name}</span>
            </button>
          ))}
        </div>
        <div class="two">
          <Field label="Aapka naam"><input class="inp" value={st.name} onInput={(e) => set('name', e.target.value)} /></Field>
          <Field label="Project 40 target date"><input class="inp" type="date" value={st.targetDate} onInput={(e) => set('targetDate', e.target.value)} /></Field>
        </div>
        <Field label="Firm ka naam (WhatsApp message ke neeche)"><input class="inp" value={st.firm} onInput={(e) => set('firm', e.target.value)} /></Field>
      </Section>

      <Section title="🔔 Order reminders">
        <div class="note">
          Naye order mein ye reminders apne aap lagenge. Har order mein alag se badal ya add bhi kar sakte ho.
        </div>
        <div class="field">
          <span class="field-l">Due date se kitne din pehle?</span>
          <div class="chips wrap">
            {[7, 5, 4, 3, 2, 1, 0].map((n) => {
              const on = st.defaultReminderDays.includes(n);
              return <Chip active={on} onClick={() => set('defaultReminderDays', on ? st.defaultReminderDays.filter((x) => x !== n) : [...st.defaultReminderDays, n].sort((a, b) => b - a))}>{n === 0 ? 'Due ke din' : `${n} din`}</Chip>;
            })}
          </div>
        </div>
        <Field label="Reminder ka time"><input class="inp" type="time" value={st.reminderTime} onInput={(e) => set('reminderTime', e.target.value)} /></Field>
        <div class="two">
          <div class="field">
            <span class="field-l">☀️ Subah ka summary</span>
            <div class="row gap"><button class="tog" onClick={() => set('morning', { ...st.morning, on: !st.morning.on })}><span class={`sw ${st.morning.on ? 'on' : ''}`} /></button>
              <input class="inp" type="time" value={st.morning.time} onInput={(e) => set('morning', { ...st.morning, time: e.target.value })} /></div>
          </div>
          <div class="field">
            <span class="field-l">🌙 Raat ka check-in</span>
            <div class="row gap"><button class="tog" onClick={() => set('night', { ...st.night, on: !st.night.on })}><span class={`sw ${st.night.on ? 'on' : ''}`} /></button>
              <input class="inp" type="time" value={st.night.time} onInput={(e) => set('night', { ...st.night, time: e.target.value })} /></div>
          </div>
        </div>
        <p class="muted small">
          {isNative ? (perm === 'granted' ? `✓ Notifications chalu · ${pending ?? 0} reminders lage hue` : '⚠️ Notification permission nahi hai') : 'Browser mein reminders nahi aate — sirf APK mein.'}
        </p>
        <div class="row gap">
          {isNative && perm !== 'granted' ? <button class="btn primary fl1" onClick={async () => setPerm(await askNotifPermission())}>Permission do</button> : null}
          <button class="btn ghost fl1" onClick={testNotification}><Icon name="bell" size={16} /> Test (5 sec)</button>
        </div>
      </Section>

      <Section title="🔨 Karigar">
        <ListEditor items={st.karigars} placeholder="Karigar ka naam" onChange={(v) => set('karigars', v)} />
      </Section>

      <Section title="🪙 Material / touch list">
        <ListEditor items={st.materials} placeholder="Jaise 92, Rose gold…" onChange={(v) => set('materials', v)} />
      </Section>

      <Section title="✅ Daily habits">
        <button class="btn ghost full" onClick={() => nav.open('personal', 'habits')}>Habits badlo / add karo</button>
      </Section>

      <Section title="💾 Backup (bahut zaroori)">
        <div class="note">
          Saara data sirf aapke phone mein hai. Hafte mein ek baar backup banao aur Google Drive ya apne WhatsApp par bhej do.
        </div>
        <button class="btn primary full" onClick={backup}><Icon name="download" size={18} /> Backup banao aur bhejo</button>
        <button class="btn ghost full" onClick={restore}><Icon name="upload" size={18} /> Backup se data wapas lao</button>
        {isNative ? (
          <div class="row gap between">
            <span class="small">Auto-backup (phone ke Documents/Project40 mein)</span>
            <button class="tog" onClick={() => set('autoBackup', !st.autoBackup)}><span class={`sw ${st.autoBackup ? 'on' : ''}`} /></button>
          </div>
        ) : null}
        {isNative ? <button class="link" onClick={autoNow}>Abhi auto-backup chalao</button> : null}
        <p class="muted small">
          {st.lastBackup ? `Aakhri backup: ${new Date(st.lastBackup).toLocaleString('en-IN')}` : 'Abhi tak koi backup nahi bheja.'}
          {st.lastAutoBackup ? ` · Auto: ${new Date(st.lastAutoBackup).toLocaleDateString('en-IN')}` : ''}
        </p>
      </Section>

      <Section title="ℹ️ App">
        <p class="small muted">
          Project 40 · v{__APP_VERSION__}. App ka icon ya naam badalna ho toh mujhe (Claude ko) nayi photo bhej do — nayi APK ban jayegi aur purana data waise hi rahega.
        </p>
      </Section>
    </div>
  );
}

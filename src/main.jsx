import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '@fontsource/fraunces/latin-600.css';
import '@fontsource/fraunces/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import './styles.css';

import { loadState, useStore, onChange, save, exportAll, update, getState } from './store.js';
import { nav, useRoute } from './nav.js';
import { Icon, ToastHost, DialogHost } from './ui.jsx';
import { App as CapApp, isNative, setBars, writeAutoBackup } from './native.js';
import { setupNotifications, scheduleSoon, rescheduleAll, buildNotifications } from './reminders.js';
window.__p40 = { buildNotifications };
import { today } from './date.js';

import { Home, BizHome } from './screens/home.jsx';
import { OrdersList, OrderForm, OrderDetail, KarigarQueue, Parties, PartyDetail } from './screens/orders.jsx';
import { Entries, EntryForm, Todos } from './screens/notes.jsx';
import { PersonalHome, Habits, CheckIn, Projects, ProjectDetail, Progress } from './screens/personal.jsx';
import { Exercises } from './screens/exercises.jsx';
import { Settings } from './screens/settings.jsx';

const SCREENS = {
  orders: OrdersList,
  orderForm: OrderForm,
  order: OrderDetail,
  queue: KarigarQueue,
  parties: Parties,
  party: PartyDetail,
  entries: Entries,
  entry: EntryForm,
  todos: Todos,
  habits: Habits,
  checkin: CheckIn,
  exercises: Exercises,
  projects: Projects,
  project: ProjectDetail,
  progress: Progress,
};
const TABS = { home: Home, biz: BizHome, personal: PersonalHome, settings: Settings };

function applyTheme(t) {
  document.documentElement.dataset.theme = t || 'paper';
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta && bg) meta.setAttribute('content', bg);
  setBars(t === 'night');
}

function Shell() {
  const s = useStore();
  const r = useRoute();
  useEffect(() => applyTheme(s.settings.theme), [s.settings.theme]);
  const top = r.stack[r.stack.length - 1];
  const Screen = top ? SCREENS[top.name] : TABS[r.tab];
  return (
    <div class="app">
      <main class="main" key={top ? top.key : r.tab}>
        {Screen ? <Screen params={top ? top.params : {}} /> : null}
      </main>
      {!top ? (
        <nav class="tabbar">
          {[
            ['home', 'home', 'Aaj'],
            ['biz', 'biz', 'Business'],
            ['personal', 'leaf', 'Personal'],
            ['settings', 'gear', 'Settings'],
          ].map(([id, ic, label]) => (
            <button class={r.tab === id ? 'on' : ''} onClick={() => nav.tab(id)}>
              <Icon name={ic} size={22} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      ) : null}
      <ToastHost />
      <DialogHost />
    </div>
  );
}

async function autoBackupIfDue(force = false) {
  const s = getState();
  if (!isNative || !s.settings.autoBackup) return;
  const last = s.settings.lastAutoBackup ? new Date(s.settings.lastAutoBackup) : null;
  const lastDay = last ? `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}-${String(last.getDate()).padStart(2, '0')}` : '';
  if (!force && lastDay === today()) return;
  const p = await writeAutoBackup(await exportAll());
  if (p) update((S) => (S.settings.lastAutoBackup = Date.now()));
}

function Boot() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    (async () => {
      await loadState();
      applyTheme(getState().settings.theme);
      setReady(true);
      onChange(scheduleSoon);
      await setupNotifications((ex) => {
        if (ex.orderId) nav.open('biz', 'order', { id: ex.orderId });
        else if (ex.kind === 'night') nav.open('personal', 'habits');
        else nav.tab('home');
      });
      rescheduleAll();
      if (isNative) {
        CapApp.addListener('backButton', () => {
          const layers = document.querySelectorAll('.sheet-bg, .viewer');
          if (layers.length) {
            layers[layers.length - 1].click();
            return;
          }
          if (!nav.back()) CapApp.minimizeApp();
        });
        CapApp.addListener('pause', async () => {
          await save();
          autoBackupIfDue();
        });
        CapApp.addListener('resume', () => {
          update(() => {}); // refresh "today" based views
          rescheduleAll();
        });
        setTimeout(() => autoBackupIfDue(), 4000);
      }
    })();
  }, []);
  if (!ready) return <div class="boot">Project 40</div>;
  return <Shell />;
}

render(<Boot />, document.getElementById('app'));

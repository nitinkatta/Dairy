import { useEffect, useState } from 'preact/hooks';
import { useStore, activeOrders } from '../store.js';
import { nav } from '../nav.js';
import { today, addDays, fmtDay, hindiWeekday } from '../date.js';
import { Header, Icon, Section, Ring } from '../ui.jsx';
import { OrderCard } from './orders.jsx';
import { TodoBlock } from './notes.jsx';
import { dayScore } from './personal.jsx';
import { notifPermission, askNotifPermission } from '../reminders.js';
import { isNative } from '../native.js';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Suprabhat';
  if (h < 17) return 'Namaste';
  return 'Shubh sandhya';
}

export function Home() {
  const s = useStore();
  const t = today();
  const act = activeOrders(s);
  const late = act.filter((o) => o.dueDate && o.dueDate < t);
  const dueToday = act.filter((o) => o.dueDate === t);
  const soon = act.filter((o) => o.dueDate > t && o.dueDate <= addDays(t, 3));
  const waiting = act.filter((o) => o.status === 'new');
  const urgent = [...late, ...dueToday, ...soon].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const sc = dayScore(s, t);
  const [perm, setPerm] = useState('granted');
  useEffect(() => { notifPermission().then(setPerm); }, []);

  return (
    <div class="page home">
      <header class="home-h">
        <div>
          <p class="muted small">{hindiWeekday()}, {fmtDay(t)}</p>
          <h1>{greeting()}, {s.settings.name} 🙏</h1>
        </div>
        <button class="icon-btn" onClick={() => nav.tab('settings')} aria-label="Settings"><Icon name="gear" /></button>
      </header>

      {isNative && perm !== 'granted' && perm !== 'web' ? (
        <button class="note warn tap" onClick={async () => setPerm(await askNotifPermission())}>
          🔔 Order reminders ke liye notification permission do — yahan tap karo
        </button>
      ) : null}

      <div class="alert-card">
        <div class="ac-stats">
          <button class={late.length ? 'late' : ''} onClick={() => nav.open('biz', 'orders', { tab: 'all' })}><b>{late.length}</b><span>Late</span></button>
          <button class={dueToday.length ? 'today' : ''} onClick={() => nav.open('biz', 'orders', { tab: 'all' })}><b>{dueToday.length}</b><span>Aaj due</span></button>
          <button class={soon.length ? 'soon' : ''} onClick={() => nav.open('biz', 'orders', { tab: 'all' })}><b>{soon.length}</b><span>3 din mein</span></button>
          <button onClick={() => nav.open('biz', 'queue')}><b>{waiting.length}</b><span>Lagana baaki</span></button>
        </div>
        {urgent.length ? (
          <div class="list tight">{urgent.slice(0, 4).map((o) => <OrderCard o={o} compact />)}</div>
        ) : (
          <p class="muted small pad">Agle 3 din mein koi order due nahi 👍</p>
        )}
        <div class="row gap">
          <button class="btn primary fl1" onClick={() => nav.open('biz', 'orderForm', {})}><Icon name="plus" size={18} stroke={2.4} /> Naya order</button>
          <button class="btn fl1" onClick={() => nav.open('biz', 'queue')}><Icon name="hammer" size={18} /> Karigar free hai?</button>
        </div>
      </div>

      <TodoBlock title="Aaj ke kaam" limit={8} />

      <div class="doors">
        <button class="door biz" onClick={() => nav.tab('biz')}>
          <Icon name="biz" size={26} />
          <b>Business</b>
          <span>{act.length} chalu orders · diary · kaam</span>
        </button>
        <button class="door per" onClick={() => nav.tab('personal')}>
          <Icon name="leaf" size={26} />
          <b>Personal</b>
          <span>Habits {sc.done}/{sc.total} · diary · body</span>
        </button>
      </div>
    </div>
  );
}

export function BizHome() {
  const s = useStore();
  const act = activeOrders(s);
  const c = (st) => s.orders.filter((o) => o.status === st).length;
  return (
    <div class="page">
      <Header title="Business" sub={s.settings.firm} />
      <button class="bigtile" onClick={() => nav.push('orders', { tab: 'new' })}>
        <span class="bt-ic"><Icon name="list" size={26} /></span>
        <span class="grow">
          <b>Order Book</b>
          <span class="muted small">{act.length} chalu · {c('new')} lagana baaki · {c('placed')} karigar ke paas · {c('ready')} ready</span>
        </span>
        <Icon name="chev" />
      </button>
      <div class="tiles">
        <button class="tile" onClick={() => nav.push('queue')}><Icon name="hammer" /><b>Karigar free hai?</b><span>{c('new')} order lagane hain</span></button>
        <button class="tile" onClick={() => nav.push('orderForm', {})}><Icon name="plus" /><b>Naya order</b><span>Party, photo, due date</span></button>
        <button class="tile" onClick={() => nav.push('entries', { kind: 'bizDiary' })}><Icon name="book" /><b>Business diary</b><span>{s.bizDiary.length} entries</span></button>
        <button class="tile" onClick={() => nav.push('parties')}><Icon name="users" /><b>Parties</b><span>{s.parties.length} customers</span></button>
      </div>
      <TodoBlock cat="biz" title="Business ke kaam" />
    </div>
  );
}

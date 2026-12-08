import { useState } from 'preact/hooks';
import { useStore, update } from '../store.js';
import { nav } from '../nav.js';
import { today, addDays, fmtDay, diffDays, monthDays, lastNDays, shortWeekday, uid, relDay, hindiWeekday } from '../date.js';
import { Header, Icon, Check, Section, Ring, Field, Chip, Sheet, Empty, toast, ask, askText } from '../ui.jsx';
import { TodoBlock } from './notes.jsx';
import { EXERCISES } from './exercises.jsx';

const MOODS = ['😞', '😕', '😐', '🙂', '😄'];

export function habitStats(s, id, ref = today()) {
  const md = monthDays(ref);
  const month = md.filter((d) => (s.habitLog[d] || []).includes(id)).length;
  let streak = 0;
  let d = ref;
  if (!(s.habitLog[d] || []).includes(id)) d = addDays(d, -1);
  while ((s.habitLog[d] || []).includes(id)) { streak++; d = addDays(d, -1); }
  return { month, monthDays: md.length, streak };
}

export function dayScore(s, d) {
  const act = s.habits.filter((h) => h.active);
  const done = (s.habitLog[d] || []).filter((id) => act.some((h) => h.id === id)).length;
  return { done, total: act.length };
}

// ---------------------------------------------------------------- personal home
export function PersonalHome() {
  const s = useStore();
  const t = today();
  const sc = dayScore(s, t);
  const ci = s.checkins[t] || {};
  const left = diffDays(t, s.settings.targetDate);
  const exDone = (s.exerciseLog[t] || []).length;
  const setMood = (m) => update((st) => { st.checkins[t] = { ...(st.checkins[t] || {}), mood: st.checkins[t] && st.checkins[t].mood === m ? '' : m }; });
  return (
    <div class="page">
      <Header title="Personal" sub="Project 40 — stronger body, clearer mind" />
      <div class="hero">
        <div>
          <span class="hero-k">Project 40</span>
          <b class="hero-n">{left > 0 ? left : 0}</b>
          <span class="hero-s">din baaki · {fmtDay(s.settings.targetDate, { year: true })}</span>
        </div>
        <button class="hero-ring" onClick={() => nav.push('habits')}>
          <Ring value={sc.done} max={sc.total} size={70} />
          <span class="small">Aaj ki habits</span>
        </button>
      </div>

      <Section title="Aaj mann kaisa hai?">
        <div class="moods big">{MOODS.map((m) => <button class={ci.mood === m ? 'on' : ''} onClick={() => setMood(m)}>{m}</button>)}</div>
      </Section>

      <div class="tiles">
        <button class="tile" onClick={() => nav.push('habits')}><Icon name="check" /><b>Daily habits</b><span>{sc.done}/{sc.total} aaj</span></button>
        <button class="tile" onClick={() => nav.push('checkin')}><Icon name="heart" /><b>Din ka check-in</b><span>Khana · meditation · body</span></button>
        <button class="tile" onClick={() => nav.push('exercises')}><Icon name="dumbbell" /><b>Exercises</b><span>{exDone}/{EXERCISES.length + (s.customExercises || []).length} aaj · demo ke saath</span></button>
        <button class="tile" onClick={() => nav.push('entries', { kind: 'journal' })}><Icon name="book" /><b>Meri diary</b><span>{s.journal.length} entries</span></button>
        <button class="tile" onClick={() => nav.push('projects')}><Icon name="target" /><b>Projects</b><span>{s.projects.filter((p) => !p.archived).length} active</span></button>
        <button class="tile" onClick={() => nav.push('progress')}><Icon name="chart" /><b>Progress</b><span>Hafta · mahina</span></button>
      </div>

      <TodoBlock cat="personal" title="Personal kaam" />
    </div>
  );
}

// ---------------------------------------------------------------- habits
export function Habits() {
  const s = useStore();
  const [d, setD] = useState(today());
  const [edit, setEdit] = useState(false);
  const act = s.habits.filter((h) => h.active);
  const log = s.habitLog[d] || [];
  const toggle = (id) =>
    update((st) => {
      const l = new Set(st.habitLog[d] || []);
      l.has(id) ? l.delete(id) : l.add(id);
      st.habitLog[d] = [...l];
    });
  if (edit) return <HabitEditor onDone={() => setEdit(false)} />;
  return (
    <div class="page">
      <Header title="Daily habits" sub={`${log.filter((id) => act.some((h) => h.id === id)).length}/${act.length} · ${d === today() ? 'Aaj' : fmtDay(d, { weekday: true })}`} onBack={() => nav.back()}
        right={<button class="icon-btn" onClick={() => setEdit(true)} aria-label="Edit"><Icon name="edit" /></button>} />
      <div class="daynav">
        <button class="icon-btn" onClick={() => setD(addDays(d, -1))}><Icon name="back" /></button>
        <b>{d === today() ? 'Aaj' : relDay(d)} · {fmtDay(d, { weekday: true })}</b>
        <button class="icon-btn" disabled={d >= today()} onClick={() => setD(addDays(d, 1))}><Icon name="chev" /></button>
      </div>
      <div class="todos">
        {act.map((h) => {
          const st = habitStats(s, h.id, d);
          return <Check on={log.includes(h.id)} onClick={() => toggle(h.id)} icon={h.icon} label={h.name} sub={`Is mahine ${st.month}/${st.monthDays} din${st.streak > 1 ? ` · 🔥 ${st.streak} din lagataar` : ''}`} />;
        })}
      </div>
      {!act.length ? <Empty text="Koi habit nahi. Upar ✏️ se add karo." /> : null}
      <p class="muted small center pad">Raat ko tick karo. Pichhle din bhi theek kar sakte ho (◀).</p>
    </div>
  );
}

function HabitEditor({ onDone }) {
  const s = useStore();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('⭐');
  const icons = ['⭐', '🧘', '🚶', '💧', '🥗', '📖', '🙏', '💪', '🌅', '😴', '📓', '🚭', '📵', '🏋️'];
  const move = (i, dir) => update((st) => {
    const j = i + dir;
    if (j < 0 || j >= st.habits.length) return;
    [st.habits[i], st.habits[j]] = [st.habits[j], st.habits[i]];
  });
  return (
    <div class="page">
      <Header title="Habits badlo" sub="Max 15 rakho — kam hi behtar" onBack={onDone} />
      <div class="list">
        {s.habits.map((h, i) => (
          <div class={`hed ${h.active ? '' : 'off'}`}>
            <span class="emo">{h.icon}</span>
            <input class="inp flat" value={h.name} onInput={(e) => update((st) => (st.habits[i].name = e.target.value))} />
            <button class="mini" onClick={() => move(i, -1)}>▲</button>
            <button class="mini" onClick={() => move(i, 1)}>▼</button>
            <button class="tog" onClick={() => update((st) => (st.habits[i].active = !st.habits[i].active))}><span class={`sw ${h.active ? 'on' : ''}`} /></button>
            <button class="mini" onClick={async () => (await ask(`"${h.name}" hatana hai?`)) && update((st) => st.habits.splice(i, 1))}><Icon name="trash" size={15} /></button>
          </div>
        ))}
      </div>
      <Section title="Nayi habit">
        <div class="chips scroll-x">{icons.map((x) => <Chip active={icon === x} onClick={() => setIcon(x)}>{x}</Chip>)}</div>
        <div class="row gap">
          <input class="inp" placeholder="Jaise: 10 min padhai" value={name} onInput={(e) => setName(e.target.value)} />
          <button class="btn" onClick={() => {
            if (!name.trim()) return;
            if (s.habits.filter((h) => h.active).length >= 15) toast('15 se zyada habits — thoda kam karo 🙂');
            update((st) => st.habits.push({ id: 'h_' + uid(), name: name.trim(), icon, active: true }));
            setName('');
          }}>Add</button>
        </div>
      </Section>
      <button class="btn primary full" onClick={onDone}>Ho gaya</button>
    </div>
  );
}

// ---------------------------------------------------------------- check-in
export function CheckIn() {
  const s = useStore();
  const [d, setD] = useState(today());
  const c = s.checkins[d] || {};
  const set = (k, v) => update((st) => { st.checkins[d] = { ...(st.checkins[d] || {}), [k]: v }; });
  const num = (k) => (e) => set(k, e.target.value === '' ? '' : Number(e.target.value));
  return (
    <div class="page form">
      <Header title="Din ka check-in" sub="Jo mann ho woh bharo — sab optional" onBack={() => nav.back()} />
      <div class="daynav">
        <button class="icon-btn" onClick={() => setD(addDays(d, -1))}><Icon name="back" /></button>
        <b>{d === today() ? 'Aaj' : relDay(d)} · {fmtDay(d, { weekday: true })}</b>
        <button class="icon-btn" disabled={d >= today()} onClick={() => setD(addDays(d, 1))}><Icon name="chev" /></button>
      </div>

      <Section title="🧠 Mann">
        <div class="moods big">{MOODS.map((m) => <button class={c.mood === m ? 'on' : ''} onClick={() => set('mood', c.mood === m ? '' : m)}>{m}</button>)}</div>
        <Field label="Aaj kya achha laga?"><textarea class="inp" rows={2} value={c.good || ''} onInput={(e) => set('good', e.target.value)} /></Field>
        <Field label="Kya achha nahi laga?"><textarea class="inp" rows={2} value={c.bad || ''} onInput={(e) => set('bad', e.target.value)} /></Field>
      </Section>

      <Section title="🧘 Meditation">
        <div class="row gap">
          <Chip active={c.medDone === true} onClick={() => set('medDone', c.medDone === true ? null : true)}>Haan, kiya</Chip>
          <Chip active={c.medDone === false} onClick={() => set('medDone', c.medDone === false ? null : false)}>Nahi</Chip>
          <input class="inp w80" type="number" inputMode="numeric" placeholder="min" value={c.medMin ?? ''} onInput={num('medMin')} />
        </div>
      </Section>

      <Section title="🍛 Khaana">
        <Field label="Breakfast"><input class="inp" value={c.breakfast || ''} onInput={(e) => set('breakfast', e.target.value)} placeholder="Jaise: besan chilla + dahi" /></Field>
        <Field label="Lunch"><input class="inp" value={c.lunch || ''} onInput={(e) => set('lunch', e.target.value)} /></Field>
        <Field label="Dinner"><input class="inp" value={c.dinner || ''} onInput={(e) => set('dinner', e.target.value)} /></Field>
        <Field label="Snacks / bahar ka"><input class="inp" value={c.snacks || ''} onInput={(e) => set('snacks', e.target.value)} /></Field>
        <div class="field">
          <span class="field-l">Protein goal (95–110 g) poora hua?</span>
          <div class="chips">{['Haan', 'Aadha', 'Nahi'].map((x) => <Chip active={c.protein === x} onClick={() => set('protein', c.protein === x ? '' : x)}>{x}</Chip>)}</div>
        </div>
        <div class="field">
          <span class="field-l">Paani (glass)</span>
          <div class="counter">
            <button class="mini" onClick={() => set('water', Math.max(0, (c.water || 0) - 1))}>−</button>
            <b>{c.water || 0}</b>
            <button class="mini" onClick={() => set('water', (c.water || 0) + 1)}>+</button>
            <span class="muted small">{'💧'.repeat(Math.min(12, c.water || 0))}</span>
          </div>
        </div>
      </Section>

      <Section title="🚶 Body & recovery">
        <div class="two">
          <Field label="Walk (minute)" hint="Dard shuru hone se pehle"><input class="inp" type="number" inputMode="numeric" value={c.walkMin ?? ''} onInput={num('walkMin')} /></Field>
          <Field label="Khade reh paaye (min)"><input class="inp" type="number" inputMode="numeric" value={c.standMin ?? ''} onInput={num('standMin')} /></Field>
        </div>
        <div class="field">
          <span class="field-l">Dard (0 = bilkul nahi, 10 = bahut zyada): <b>{c.pain ?? '—'}</b></span>
          <input type="range" min="0" max="10" step="1" value={c.pain ?? 0} onInput={(e) => set('pain', Number(e.target.value))} />
        </div>
        <div class="two">
          <Field label="Neend (ghante)"><input class="inp" type="number" step="0.5" inputMode="decimal" value={c.sleep ?? ''} onInput={num('sleep')} /></Field>
          <div class="field"><span class="field-l">Yoga class</span>
            <div class="chips"><Chip active={c.yoga === true} onClick={() => set('yoga', c.yoga === true ? null : true)}>Gaya</Chip><Chip active={c.yoga === false} onClick={() => set('yoga', c.yoga === false ? null : false)}>Nahi</Chip></div>
          </div>
        </div>
        <Field label="Body notes" hint="Kahan dard, kitni der, kya karne se badha / ghata"><textarea class="inp" rows={2} value={c.bodyNote || ''} onInput={(e) => set('bodyNote', e.target.value)} /></Field>
      </Section>
      <p class="muted small center pad">Sab apne aap save hota hai ✓</p>
    </div>
  );
}

// ---------------------------------------------------------------- projects
export function Projects() {
  const s = useStore();
  const [name, setName] = useState('');
  const act = s.projects.filter((p) => !p.archived);
  const arch = s.projects.filter((p) => p.archived);
  return (
    <div class="page">
      <Header title="Projects" sub="3–4 cheezein jin par is saal kaam karna hai" onBack={() => nav.back()} />
      {act.length ? act.map((p) => {
        const done = (p.tasks || []).filter((t) => t.done).length;
        return (
          <button class="proj" onClick={() => nav.push('project', { id: p.id })}>
            <span class="grow"><b>{p.name}</b><span class="muted small">{p.goal || 'Goal likho'}</span></span>
            <span class="muted small">{done}/{(p.tasks || []).length} · {(p.notes || []).length} notes</span>
          </button>
        );
      }) : <Empty icon="target" text="Abhi koi project nahi. Jaise: 15 pull-ups, Kedarnath trek, YouTube channel…" />}
      <div class="row gap pad">
        <input class="inp" placeholder="Naya project ka naam" value={name} onInput={(e) => setName(e.target.value)} />
        <button class="btn" onClick={() => {
          if (!name.trim()) return;
          if (act.length >= 4) toast('4 se zyada active projects — focus kam ho jayega');
          const id = uid();
          update((st) => st.projects.push({ id, name: name.trim(), goal: '', tasks: [], notes: [], createdAt: Date.now() }));
          setName('');
          nav.push('project', { id });
        }}>Add</button>
      </div>
      {arch.length ? <Section title="Poore / band kiye">{arch.map((p) => <button class="proj muted" onClick={() => nav.push('project', { id: p.id })}><b>{p.name}</b></button>)}</Section> : null}
    </div>
  );
}

export function ProjectDetail({ params }) {
  const s = useStore();
  const i = s.projects.findIndex((p) => p.id === params.id);
  const p = s.projects[i];
  const [t, setT] = useState('');
  const [n, setN] = useState('');
  if (!p) return <div class="page"><Header title="Project" onBack={() => nav.back()} /></div>;
  const up = (fn) => update((st) => fn(st.projects.find((x) => x.id === p.id)));
  return (
    <div class="page">
      <Header title={p.name} onBack={() => nav.back()} right={
        <button class="icon-btn" onClick={async () => { const v = await askText('Project ka naam', p.name); if (v && v.trim()) up((x) => (x.name = v.trim())); }}><Icon name="edit" /></button>
      } />
      <Field label="Goal — kab tak, kya hasil karna hai?"><textarea class="inp" rows={2} value={p.goal} onInput={(e) => up((x) => (x.goal = e.target.value))} /></Field>
      <Section title="Steps / tasks">
        <div class="todos">
          {(p.tasks || []).map((tk) => (
            <Check on={tk.done} label={tk.text} onClick={() => up((x) => { const y = x.tasks.find((z) => z.id === tk.id); y.done = !y.done; })}
              right={<span class="x-del" onClick={(e) => { e.stopPropagation(); up((x) => (x.tasks = x.tasks.filter((z) => z.id !== tk.id))); }}><Icon name="x" size={16} /></span>} />
          ))}
        </div>
        <div class="todo-add">
          <input class="inp" placeholder="Naya step" value={t} onInput={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && t.trim()) { up((x) => x.tasks.push({ id: uid(), text: t.trim(), done: false })); setT(''); } }} />
          <button class="btn sq" onClick={() => { if (t.trim()) { up((x) => x.tasks.push({ id: uid(), text: t.trim(), done: false })); setT(''); } }}><Icon name="plus" /></button>
        </div>
      </Section>
      <Section title="Ideas & notes">
        <textarea class="inp" rows={3} placeholder="Koi idea, progress, seekh…" value={n} onInput={(e) => setN(e.target.value)} />
        <button class="btn full" onClick={() => { if (n.trim()) { up((x) => x.notes.unshift({ id: uid(), text: n.trim(), date: today() })); setN(''); } }}>Note add karo</button>
        {(p.notes || []).map((nt) => (
          <div class="pnote"><span class="muted small">{fmtDay(nt.date, { weekday: true })}</span><p class="pre">{nt.text}</p>
            <span class="x-del" onClick={async () => (await ask('Note hatana hai?')) && up((x) => (x.notes = x.notes.filter((z) => z.id !== nt.id)))}><Icon name="x" size={14} /></span></div>
        ))}
      </Section>
      <div class="row gap">
        <button class="btn ghost fl1" onClick={() => up((x) => (x.archived = !x.archived))}>{p.archived ? 'Wapas active karo' : 'Poora / band karo'}</button>
        <button class="btn danger ghost" onClick={async () => { if (await ask('Project delete karna hai?')) { update((st) => (st.projects = st.projects.filter((x) => x.id !== p.id))); nav.back(); } }}><Icon name="trash" size={16} /></button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- progress
function Spark({ values, max, color = 'var(--accent)', h = 60, unit = '' }) {
  const w = 300;
  const pts = values.map((v, i) => (v == null || v === '' ? null : [(i / Math.max(1, values.length - 1)) * w, h - (Math.min(max, v) / max) * (h - 8) - 4]));
  const segs = [];
  let cur = [];
  pts.forEach((p) => { if (p) cur.push(p); else if (cur.length) { segs.push(cur); cur = []; } });
  if (cur.length) segs.push(cur);
  const has = pts.some(Boolean);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} class="spark" preserveAspectRatio="none">
      <line x1="0" y1={h - 4} x2={w} y2={h - 4} stroke="var(--line)" />
      {segs.map((sg) => <polyline points={sg.map((p) => p.join(',')).join(' ')} fill="none" stroke={color} stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke" />)}
      {pts.map((p) => (p ? <circle cx={p[0]} cy={p[1]} r="2.5" fill={color} /> : null))}
      {!has ? <text x={w / 2} y={h / 2} text-anchor="middle" class="demo-t">Abhi data nahi — check-in bharo</text> : null}
    </svg>
  );
}

export function Progress() {
  const s = useStore();
  const d14 = lastNDays(14);
  const d30 = lastNDays(30);
  const act = s.habits.filter((h) => h.active);
  let streak = 0;
  for (let d = today(); ; d = addDays(d, -1)) {
    const sc = dayScore(s, d);
    if (sc.total && sc.done / sc.total >= 0.6) streak++;
    else if (d !== today()) break;
    if (streak > 400) break;
  }
  const walk = d30.map((d) => (s.checkins[d] || {}).walkMin);
  const pain = d30.map((d) => (s.checkins[d] || {}).pain);
  const sleep = d30.map((d) => (s.checkins[d] || {}).sleep);
  const maxWalk = Math.max(30, ...walk.filter((v) => typeof v === 'number'));
  const ordersThisMonth = s.orders.filter((o) => o.deliveredAt && new Date(o.deliveredAt).getMonth() === new Date().getMonth() && new Date(o.deliveredAt).getFullYear() === new Date().getFullYear());
  const onTime = ordersThisMonth.filter((o) => {
    const dd = new Date(o.deliveredAt);
    const ds = `${dd.getFullYear()}-${String(dd.getMonth() + 1).padStart(2, '0')}-${String(dd.getDate()).padStart(2, '0')}`;
    return ds <= o.dueDate;
  }).length;
  return (
    <div class="page">
      <Header title="Progress" sub={`🔥 ${streak} din se 60%+ habits`} onBack={() => nav.back()} />
      <Section title="Pichhle 14 din — habits">
        <div class="bars">
          {d14.map((d) => {
            const sc = dayScore(s, d);
            const pct = sc.total ? sc.done / sc.total : 0;
            return (
              <div class="bar">
                <span class="bar-v" style={{ height: `${Math.max(4, pct * 100)}%`, opacity: 0.35 + pct * 0.65 }} />
                <span class="bar-l">{shortWeekday(d)}</span>
                <span class="bar-m">{(s.checkins[d] || {}).mood || ''}</span>
              </div>
            );
          })}
        </div>
      </Section>
      <Section title="30 din — har habit">
        {act.map((h) => {
          const n = d30.filter((d) => (s.habitLog[d] || []).includes(h.id)).length;
          return (
            <div class="hbar"><span>{h.icon} {h.name}</span><span class="hb"><span style={{ width: `${(n / 30) * 100}%` }} /></span><b>{n}</b></div>
          );
        })}
      </Section>
      <Section title="Walk (minute) — 30 din"><Spark values={walk} max={maxWalk} /></Section>
      <Section title="Dard (0–10) — 30 din"><Spark values={pain} max={10} color="var(--late)" /></Section>
      <Section title="Neend (ghante) — 30 din"><Spark values={sleep} max={10} color="var(--placed)" /></Section>
      <Section title="Business — is mahine">
        <div class="kv">
          <div><span>Delivered orders</span><b>{ordersThisMonth.length}</b></div>
          <div><span>Time par</span><b>{ordersThisMonth.length ? `${onTime}/${ordersThisMonth.length}` : '—'}</b></div>
          <div><span>Abhi chalu</span><b>{s.orders.filter((o) => o.status !== 'delivered').length}</b></div>
        </div>
      </Section>
    </div>
  );
}

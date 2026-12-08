// Shared: diary/journal entries + to-do list.
import { useState } from 'preact/hooks';
import { useStore, update, saveImage, todaysTodos } from '../store.js';
import { nav } from '../nav.js';
import { today, fmtDay, uid, relDay, hindiWeekday } from '../date.js';
import { Header, Icon, Empty, Field, Chip, Img, PhotoViewer, Check, toast, Section, ask } from '../ui.jsx';
import { takePhoto } from '../native.js';

const KIND = {
  bizDiary: { title: 'Business Diary', empty: 'Business ki baatein, deals, ideas, hisaab ki notes — yahan likho.', ph: 'Aaj business mein kya hua? Kis se baat hui, kya decide kiya…' },
  journal: { title: 'Meri Diary', empty: 'Din kaisa raha, kya seekha, kya mehsoos kiya — yahan likho.', ph: 'Aaj ka din…' },
};

export function Entries({ params }) {
  const kind = params.kind;
  const s = useStore();
  const [q, setQ] = useState('');
  const all = [...(s[kind] || [])].sort((a, b) => (b.date + (b.createdAt || 0)).localeCompare(a.date + (a.createdAt || 0)));
  const list = q ? all.filter((e) => (e.title + ' ' + e.text).toLowerCase().includes(q.toLowerCase())) : all;
  const groups = {};
  list.forEach((e) => (groups[e.date] = groups[e.date] || []).push(e));
  return (
    <div class="page">
      <Header title={KIND[kind].title} sub={`${all.length} entries`} onBack={() => nav.back()} />
      <input class="search" placeholder="Dhoondho…" value={q} onInput={(e) => setQ(e.target.value)} />
      {kind === 'journal' ? (
        <button class="karigar-cta soft" onClick={() => nav.push('entry', { kind, paste: true })}>
          <span class="kc-ic"><Icon name="paste" /></span>
          <span class="kc-t"><b>ChatGPT / Claude se paste karo</b><span>Baat-cheet ka summary copy karke yahan daal do</span></span>
          <Icon name="chev" />
        </button>
      ) : null}
      {Object.keys(groups).length ? (
        Object.entries(groups).map(([d, es]) => (
          <div class="dgroup">
            <div class="dg-h">{fmtDay(d, { weekday: true })} <span class="muted small">· {relDay(d)}</span></div>
            {es.map((e) => (
              <button class="entry" onClick={() => nav.push('entry', { kind, id: e.id })}>
                {e.mood ? <span class="emo">{e.mood}</span> : null}
                <span class="grow">
                  {e.title ? <b>{e.title}</b> : null}
                  <span class="clip">{e.text}</span>
                  {e.source === 'ai' ? <span class="badge tone-ai">AI summary</span> : null}
                </span>
                {(e.photos || []).length ? <Icon name="image" size={16} /> : null}
              </button>
            ))}
          </div>
        ))
      ) : (
        <Empty icon="book" text={q ? 'Kuch nahi mila' : KIND[kind].empty} />
      )}
      <button class="fab" onClick={() => nav.push('entry', { kind })}>
        <Icon name="plus" size={24} stroke={2.4} /> Likho
      </button>
    </div>
  );
}

const MOODS = ['😞', '😕', '😐', '🙂', '😄'];

export function EntryForm({ params }) {
  const { kind, id, paste } = params;
  const s = useStore();
  const ex = id ? s[kind].find((e) => e.id === id) : null;
  const [f, setF] = useState(() => ex ? { ...ex } : { date: today(), title: '', text: '', mood: '', photos: [], source: paste ? 'ai' : 'me' });
  const [viewer, setViewer] = useState(null);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const saveIt = () => {
    if (!f.text.trim() && !f.title.trim()) return toast('Kuch toh likho 🙂');
    update((st) => {
      if (ex) {
        const i = st[kind].findIndex((e) => e.id === ex.id);
        st[kind][i] = { ...f, updatedAt: Date.now() };
      } else st[kind].push({ ...f, id: uid(), createdAt: Date.now() });
    });
    toast('Save ho gaya ✅');
    nav.back();
  };
  const del = async () => {
    if (!(await ask('Ye entry delete karni hai?', 'Delete'))) return;
    update((st) => (st[kind] = st[kind].filter((e) => e.id !== ex.id)));
    nav.back();
  };
  const pasteClip = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t) set('text', (f.text ? f.text + '\n\n' : '') + t);
    } catch {
      toast('Text box mein long-press karke Paste karo');
    }
  };
  const addPhoto = async () => {
    const d = await takePhoto('prompt');
    if (!d) return;
    const pid = await saveImage(d);
    setF((x) => ({ ...x, photos: [...(x.photos || []), pid] }));
  };
  return (
    <div class="page form">
      <Header
        title={ex ? 'Entry' : paste ? 'AI summary paste' : 'Nayi entry'}
        sub={KIND[kind].title}
        onBack={() => nav.back()}
        right={ex ? <button class="icon-btn" onClick={del} aria-label="Delete"><Icon name="trash" /></button> : null}
      />
      <div class="two">
        <Field label="Date"><input class="inp" type="date" value={f.date} onInput={(e) => set('date', e.target.value)} /></Field>
        <Field label="Title (optional)"><input class="inp" value={f.title} onInput={(e) => set('title', e.target.value)} /></Field>
      </div>
      {kind === 'journal' ? (
        <div class="field">
          <span class="field-l">Mood</span>
          <div class="moods">{MOODS.map((m) => <button class={f.mood === m ? 'on' : ''} onClick={() => set('mood', f.mood === m ? '' : m)}>{m}</button>)}</div>
        </div>
      ) : null}
      {paste ? <button class="btn ghost" onClick={pasteClip}><Icon name="paste" size={16} /> Clipboard se paste</button> : null}
      <textarea class="inp diary" rows={12} value={f.text} placeholder={KIND[kind].ph} onInput={(e) => set('text', e.target.value)} />
      <div class="pgrid">
        {(f.photos || []).map((pid) => (
          <div class="pg-i"><Img id={pid} onClick={() => setViewer(pid)} />
            <button class="pg-x" onClick={() => setF((x) => ({ ...x, photos: x.photos.filter((p) => p !== pid) }))}><Icon name="x" size={14} /></button>
          </div>
        ))}
        <button class="pg-add" onClick={addPhoto}><Icon name="image" /><span>Photo</span></button>
      </div>
      <div class="sticky-save"><button class="btn primary full" onClick={saveIt}>Save karo</button></div>
      <PhotoViewer id={viewer} onClose={() => setViewer(null)} />
    </div>
  );
}

// ---------------------------------------------------------------- to-do
export function TodoBlock({ cat = null, title = 'Aaj ke kaam', limit = 0, showCat = true }) {
  const s = useStore();
  const [txt, setTxt] = useState('');
  const [newCat, setNewCat] = useState(cat || 'biz');
  const list = todaysTodos(s, cat);
  const doneN = list.filter((t) => t.done).length;
  const add = () => {
    const t = txt.trim();
    if (!t) return;
    update((st) => st.todos.push({ id: uid(), text: t, cat: cat || newCat, date: today(), done: false, createdAt: Date.now() }));
    setTxt('');
  };
  const toggle = (id) =>
    update((st) => {
      const x = st.todos.find((y) => y.id === id);
      x.done = !x.done;
      x.doneDate = x.done ? today() : null;
    });
  const del = (id) => update((st) => (st.todos = st.todos.filter((y) => y.id !== id)));
  const shown = limit ? list.slice(0, limit) : list;
  return (
    <Section
      title={<>{title} <span class="muted small">{list.length ? `${doneN}/${list.length}` : ''}</span></>}
      action={limit && list.length > limit ? <button class="link" onClick={() => nav.push('todos', { cat })}>Sab dekho</button> : null}
    >
      <div class="todo-add">
        {!cat && showCat ? (
          <button class={`cat-t ${newCat}`} onClick={() => setNewCat(newCat === 'biz' ? 'personal' : 'biz')}>{newCat === 'biz' ? 'Biz' : 'Me'}</button>
        ) : null}
        <input class="inp" placeholder="Naya kaam likho, Enter dabao" value={txt} onInput={(e) => setTxt(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button class="btn sq" onClick={add} aria-label="Add"><Icon name="plus" stroke={2.4} /></button>
      </div>
      {shown.length ? (
        <div class="todos">
          {shown.map((t) => (
            <Check
              on={t.done}
              onClick={() => toggle(t.id)}
              label={t.text}
              sub={!t.done && t.date < today() ? `${relDay(t.date)} se pending` : null}
              right={
                <span class="row gap-s">
                  {!cat ? <span class={`cat-dot ${t.cat}`} /> : null}
                  <span class="x-del" onClick={(e) => { e.stopPropagation(); del(t.id); }}><Icon name="x" size={16} /></span>
                </span>
              }
            />
          ))}
        </div>
      ) : (
        <p class="muted small pad">Aaj ke liye koi kaam nahi likha.</p>
      )}
    </Section>
  );
}

export function Todos({ params }) {
  const s = useStore();
  const cat = params.cat || null;
  const done = s.todos.filter((t) => t.done && (!cat || t.cat === cat) && t.doneDate !== today()).sort((a, b) => (b.doneDate || '').localeCompare(a.doneDate || '')).slice(0, 40);
  return (
    <div class="page">
      <Header title={cat === 'biz' ? 'Business ke kaam' : cat === 'personal' ? 'Personal kaam' : 'Saare kaam'} sub={`${hindiWeekday()}, ${fmtDay(today())}`} onBack={() => nav.back()} />
      <TodoBlock cat={cat} title="Aaj" />
      {done.length ? (
        <Section title="Pichhle kiye hue">
          {done.map((t) => <div class="done-row"><Icon name="check" size={14} /> <span>{t.text}</span> <span class="muted small">{fmtDay(t.doneDate)}</span></div>)}
        </Section>
      ) : null}
    </div>
  );
}

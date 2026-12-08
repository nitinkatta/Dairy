// Gentle exercise library with simple animated demos (from the Project 40 plan).
import { useState } from 'preact/hooks';
import { useStore, update } from '../store.js';
import { nav } from '../nav.js';
import { today, uid } from '../date.js';
import { Header, Check, Section, Icon, Sheet, Field, toast } from '../ui.jsx';

const ink = 'var(--ink)';
const acc = 'var(--accent)';
const DUR = '3.2s';

function Floor() {
  return <line x1="10" y1="92" x2="190" y2="92" stroke="var(--line)" stroke-width="2" />;
}

function PelvicTilt() {
  return (
    <svg viewBox="0 0 200 110" class="demo">
      <Floor />
      <circle cx="40" cy="78" r="9" fill="none" stroke={ink} stroke-width="3" />
      <path stroke={ink} stroke-width="4" fill="none" stroke-linecap="round" d="M50 82 Q82 72 110 84">
        <animate attributeName="d" dur={DUR} repeatCount="indefinite" values="M50 82 Q82 72 110 84;M50 84 Q82 90 110 86;M50 82 Q82 72 110 84" />
      </path>
      <path stroke={acc} stroke-width="2" stroke-dasharray="3 3" fill="none" d="M62 88 Q82 80 100 88">
        <animate attributeName="opacity" dur={DUR} repeatCount="indefinite" values="1;0;1" />
      </path>
      <polyline points="110,84 136,56 156,88" fill="none" stroke={ink} stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
      <line x1="56" y1="86" x2="98" y2="88" stroke={ink} stroke-width="3" stroke-linecap="round" />
      <text x="100" y="20" text-anchor="middle" class="demo-t">Kamar ko zameen se chipkao → dheere chhodo</text>
    </svg>
  );
}

function KneeRolls() {
  return (
    <svg viewBox="0 0 200 110" class="demo">
      <Floor />
      <line x1="40" y1="90" x2="160" y2="90" stroke={ink} stroke-width="3" stroke-linecap="round" />
      <circle cx="100" cy="70" r="8" fill="none" stroke="var(--line)" stroke-width="3" />
      <g>
        <animateTransform attributeName="transform" type="rotate" dur="4s" repeatCount="indefinite" values="0 100 90;-28 100 90;0 100 90;28 100 90;0 100 90" />
        <line x1="92" y1="90" x2="92" y2="42" stroke={ink} stroke-width="5" stroke-linecap="round" />
        <line x1="108" y1="90" x2="108" y2="42" stroke={ink} stroke-width="5" stroke-linecap="round" />
        <circle cx="92" cy="40" r="4" fill={acc} />
        <circle cx="108" cy="40" r="4" fill={acc} />
      </g>
      <text x="100" y="18" text-anchor="middle" class="demo-t">Pair ki taraf se view · ghutne dheere left-right</text>
    </svg>
  );
}

function GluteSqueeze() {
  return (
    <svg viewBox="0 0 200 110" class="demo">
      <Floor />
      <circle cx="40" cy="78" r="9" fill="none" stroke={ink} stroke-width="3" />
      <path stroke={ink} stroke-width="4" fill="none" stroke-linecap="round" d="M50 82 Q82 80 110 84" />
      <ellipse cx="108" cy="84" rx="10" ry="6" fill={acc}>
        <animate attributeName="opacity" dur="2.4s" repeatCount="indefinite" values="0.1;0.75;0.75;0.1" />
      </ellipse>
      <polyline points="110,84 136,56 156,88" fill="none" stroke={ink} stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
      <line x1="56" y1="86" x2="98" y2="88" stroke={ink} stroke-width="3" stroke-linecap="round" />
      <text x="100" y="20" text-anchor="middle" class="demo-t">Hips tight karo 3–5 sec · saans mat roko</text>
    </svg>
  );
}

function HeelRaise() {
  return (
    <svg viewBox="0 0 200 110" class="demo">
      <Floor />
      <path d="M48 92 V52 H66 V92 M48 70 H66" fill="none" stroke="var(--line)" stroke-width="3" />
      <g>
        <animateTransform attributeName="transform" type="translate" dur="2.6s" repeatCount="indefinite" values="0 0;0 -7;0 -7;0 0" />
        <circle cx="104" cy="18" r="8" fill="none" stroke={ink} stroke-width="3" />
        <line x1="104" y1="27" x2="104" y2="58" stroke={ink} stroke-width="4" stroke-linecap="round" />
        <polyline points="104,34 84,46 66,52" fill="none" stroke={ink} stroke-width="3" stroke-linecap="round" />
        <line x1="104" y1="58" x2="102" y2="84" stroke={ink} stroke-width="4" stroke-linecap="round" />
      </g>
      <line x1="114" y1="91" x2="98" y2="91" stroke={ink} stroke-width="4" stroke-linecap="round">
        <animate attributeName="y2" dur="2.6s" repeatCount="indefinite" values="91;83;83;91" />
        <animate attributeName="x2" dur="2.6s" repeatCount="indefinite" values="98;101;101;98" />
      </line>
      <text x="130" y="40" class="demo-t" text-anchor="start">Kursi pakad kar</text>
      <text x="130" y="54" class="demo-t" text-anchor="start">panjon par utho</text>
    </svg>
  );
}

function ShoulderSqueeze() {
  return (
    <svg viewBox="0 0 200 110" class="demo">
      <circle cx="100" cy="16" r="9" fill="none" stroke={ink} stroke-width="3" />
      <path d="M72 34 Q100 26 128 34 L122 92 H78 Z" fill="none" stroke={ink} stroke-width="3" stroke-linejoin="round" />
      <line x1="100" y1="34" x2="100" y2="90" stroke="var(--line)" stroke-width="2" stroke-dasharray="3 3" />
      <path d="M80 42 l10 2 -4 16 z" fill={acc}>
        <animateTransform attributeName="transform" type="translate" dur="2.6s" repeatCount="indefinite" values="0 0;6 0;6 0;0 0" />
      </path>
      <path d="M120 42 l-10 2 4 16 z" fill={acc}>
        <animateTransform attributeName="transform" type="translate" dur="2.6s" repeatCount="indefinite" values="0 0;-6 0;-6 0;0 0" />
      </path>
      <text x="100" y="106" text-anchor="middle" class="demo-t">Peeche se view · shoulder blades paas lao</text>
    </svg>
  );
}

export const EXERCISES = [
  { id: 'ex_pt', name: 'Pelvic tilt', hi: 'Kamar chipkana', reps: '8–10 dheere reps', Demo: PelvicTilt,
    steps: ['Peeth ke bal leto, ghutne mode, pair zameen par.', 'Pet halka andar khincho aur kamar ka niche wala hissa zameen se chipkao.', '2–3 second rukko, dheere wapas chhodo.'] },
  { id: 'ex_kr', name: 'Knee rolls', hi: 'Ghutne ghumana', reps: '5 baar har side', Demo: KneeRolls,
    steps: ['Peeth ke bal leto, ghutne saath mein, pair zameen par.', 'Dono ghutne dheere ek side girao — sirf jitna aaram se jaaye.', 'Beech mein wapas, phir doosri side. Kandhe zameen par rahein.'] },
  { id: 'ex_gs', name: 'Glute squeeze', hi: 'Hips tight karna', reps: '5–8 reps, 3–5 sec hold', Demo: GluteSqueeze,
    steps: ['Leto ya khade raho, body relaxed.', 'Hips (butt) ki muscles tight karo, 3–5 second.', 'Saans chalti rahe — rokna nahi. Phir relax.'] },
  { id: 'ex_hr', name: 'Supported heel raises', hi: 'Panjon par uthna', reps: '5 reps se shuru', Demo: HeelRaise,
    steps: ['Kursi ya counter pakad kar seedhe khade raho.', 'Dheere panjon par utho.', 'Dheere wapas neeche. Khade rehna comfortable ho tabhi karo.'] },
  { id: 'ex_ss', name: 'Shoulder blade squeeze', hi: 'Kandhe peeche', reps: '5–10 reps', Demo: ShoulderSqueeze,
    steps: ['Seedhe baitho ya khade raho.', 'Dono shoulder blades peeche ki taraf paas lao.', 'Kamar ko arch mat karo. 2 sec rukko, chhodo.'] },
];

export function Exercises() {
  const s = useStore();
  const d = today();
  const done = s.exerciseLog[d] || [];
  const [open, setOpen] = useState(null);
  const [add, setAdd] = useState(false);
  const [nf, setNf] = useState({ name: '', reps: '', note: '' });
  const all = [...EXERCISES, ...(s.customExercises || [])];
  const toggle = (id) =>
    update((st) => {
      const l = new Set(st.exerciseLog[d] || []);
      l.has(id) ? l.delete(id) : l.add(id);
      st.exerciseLog[d] = [...l];
    });
  return (
    <div class="page">
      <Header title="Exercises" sub={`Aaj ${done.length}/${all.length} kiye`} onBack={() => nav.back()} />
      <div class="note warn">
        Ye halki (gentle) movements hain — therapist se confirm kar lo kaunsi aapke liye theek hain. Agar dard pair mein neeche jaaye, groin mein sujan badhe, ya baad mein dard zyada ho — wahin ruk jao.
      </div>
      {all.map((ex) => (
        <div class={`excard ${open === ex.id ? 'open' : ''}`}>
          <Check on={done.includes(ex.id)} onClick={() => toggle(ex.id)} label={ex.name} sub={`${ex.hi ? ex.hi + ' · ' : ''}${ex.reps || ''}`}
            right={<span class="x-del" onClick={(e) => { e.stopPropagation(); setOpen(open === ex.id ? null : ex.id); }}><Icon name={open === ex.id ? 'x' : 'chev'} size={18} /></span>} />
          {open === ex.id ? (
            <div class="ex-body">
              {ex.Demo ? <ex.Demo /> : null}
              {ex.steps ? <ol>{ex.steps.map((t) => <li>{t}</li>)}</ol> : <p class="pre">{ex.note}</p>}
              {ex.custom ? <button class="btn danger ghost sm" onClick={() => update((st) => (st.customExercises = st.customExercises.filter((c) => c.id !== ex.id)))}>Hatao</button> : null}
            </div>
          ) : null}
        </div>
      ))}
      <button class="btn ghost full" onClick={() => setAdd(true)}><Icon name="plus" size={16} /> Apni exercise add karo</button>
      <Sheet open={add} onClose={() => setAdd(false)} title="Nayi exercise">
        <Field label="Naam"><input class="inp" value={nf.name} onInput={(e) => setNf({ ...nf, name: e.target.value })} /></Field>
        <Field label="Reps / time"><input class="inp" value={nf.reps} placeholder="Jaise 10 reps, 2 min" onInput={(e) => setNf({ ...nf, reps: e.target.value })} /></Field>
        <Field label="Kaise karni hai"><textarea class="inp" rows={3} value={nf.note} onInput={(e) => setNf({ ...nf, note: e.target.value })} /></Field>
        <button class="btn primary full" onClick={() => {
          if (!nf.name.trim()) return toast('Naam daalo');
          update((st) => st.customExercises.push({ id: 'cx_' + uid(), name: nf.name.trim(), reps: nf.reps, note: nf.note, custom: true }));
          setNf({ name: '', reps: '', note: '' });
          setAdd(false);
        }}>Add karo</button>
      </Sheet>
    </div>
  );
}

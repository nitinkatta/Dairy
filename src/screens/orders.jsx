import { useEffect, useMemo, useState } from 'preact/hooks';
import { useStore, update, STATUS, STATUS_ORDER, saveImage, deleteImage, upsertParty, getImage } from '../store.js';
import { nav } from '../nav.js';
import { today, addDays, fmtDay, dueLabel, uid, diffDays, fmtTime } from '../date.js';
import { Header, Icon, WaIcon, Chip, Badge, Field, Thumb, Img, Sheet, PhotoViewer, Empty, Section, toast, ask, askText, say } from '../ui.jsx';
import { takePhoto, whatsapp, call, shareText, isNative, loadContacts, searchContacts, pickContact, contactsPermission } from '../native.js';
import { defaultReminders, reminderFireTime, reminderLabel, notifPermission, askNotifPermission } from '../reminders.js';

// ---------------------------------------------------------------- list
export function OrdersList({ params }) {
  const s = useStore();
  const [tab, setTab] = useState(params.tab || 'new');
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);

  const counts = useMemo(() => {
    const c = { new: 0, placed: 0, ready: 0, delivered: 0, all: s.orders.length };
    s.orders.forEach((o) => (c[o.status] = (c[o.status] || 0) + 1));
    return c;
  }, [s.orders, s.orders.length]);

  let list = s.orders.filter((o) => tab === 'all' || o.status === tab);
  if (q.trim()) {
    const k = q.trim().toLowerCase();
    list = s.orders.filter((o) => [o.party, o.phone, o.details, o.material, o.karigar].join(' ').toLowerCase().includes(k));
  }
  list = [...list].sort((a, b) =>
    tab === 'delivered' ? (b.deliveredAt || 0) - (a.deliveredAt || 0) : (a.dueDate || '9999').localeCompare(b.dueDate || '9999')
  );

  return (
    <div class="page">
      <Header
        title="Order Book"
        sub={`${counts.new + counts.placed + counts.ready} chalu orders`}
        onBack={() => nav.back()}
        right={
          <button class="icon-btn" onClick={() => setSearching(!searching)} aria-label="Search">
            <Icon name={searching ? 'x' : 'search'} />
          </button>
        }
      />
      {searching ? <input class="search" autoFocus placeholder="Party, karigar, details…" value={q} onInput={(e) => setQ(e.target.value)} /> : null}

      <button class="karigar-cta" onClick={() => nav.push('queue')}>
        <span class="kc-ic"><Icon name="hammer" /></span>
        <span class="kc-t">
          <b>Karigar free hai?</b>
          <span>{counts.new ? `${counts.new} order lagana baaki — sabse urgent pehle` : 'Sab order lag chuke hain 👍'}</span>
        </span>
        <Icon name="chev" />
      </button>

      {!q.trim() ? (
        <div class="seg scroll-x">
          {['new', 'placed', 'ready', 'delivered', 'all'].map((t) => (
            <button class={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
              {t === 'all' ? 'Sab' : STATUS[t].short} <span class="cnt">{counts[t] || 0}</span>
            </button>
          ))}
        </div>
      ) : null}

      <div class="list">
        {list.length ? list.map((o) => <OrderCard o={o} key={o.id} />) : <Empty icon="list" text={q ? 'Kuch nahi mila' : 'Is list mein koi order nahi'} />}
      </div>

      <button class="fab" onClick={() => nav.push('orderForm', {})}>
        <Icon name="plus" size={24} stroke={2.4} /> Naya order
      </button>
    </div>
  );
}

export function OrderCard({ o, compact }) {
  const dl = o.dueDate ? dueLabel(o.dueDate) : null;
  return (
    <button class={`ocard ${compact ? 'compact' : ''}`} onClick={() => nav.push('order', { id: o.id })}>
      <Thumb id={o.partyPhoto || (o.photos || [])[0]} name={o.party} size={compact ? 42 : 52} />
      <span class="oc-m">
        <span class="oc-t">{o.party || 'Bina naam'}</span>
        <span class="oc-d">{(o.details || '').split('\n')[0] || '—'}</span>
        <span class="oc-b">
          {o.material ? <Badge tone="metal">{o.material}</Badge> : null}
          {o.status !== 'delivered' && dl ? <Badge tone={dl.tone}>{dl.text}</Badge> : null}
          {o.status === 'delivered' ? <Badge tone="done">Delivered</Badge> : <Badge tone={STATUS[o.status].tone}>{STATUS[o.status].short}</Badge>}
          {o.karigar && o.status === 'placed' ? <span class="muted small">· {o.karigar}</span> : null}
        </span>
      </span>
      <span class="oc-due">
        <b>{o.dueDate ? fmtDay(o.dueDate).split(' ')[0] : ''}</b>
        <span>{o.dueDate ? fmtDay(o.dueDate).split(' ').slice(1).join(' ') : ''}</span>
      </span>
    </button>
  );
}

// ---------------------------------------------------------------- karigar picker
export function KarigarSheet({ open, onClose, onPick, current, allowLater = true }) {
  const s = useStore();
  const [txt, setTxt] = useState('');
  const pick = (name) => {
    const n = (name || '').trim();
    if (n && !s.settings.karigars.includes(n)) update((st) => st.settings.karigars.push(n));
    onPick(n);
    setTxt('');
  };
  const load = (k) => s.orders.filter((o) => o.status === 'placed' && o.karigar === k).length;
  return (
    <Sheet open={open} onClose={onClose} title="Kis karigar ko diya?">
      <div class="chips wrap">
        {s.settings.karigars.map((k) => (
          <Chip active={current === k} onClick={() => pick(k)}>
            {k} {load(k) ? <span class="cnt">{load(k)}</span> : null}
          </Chip>
        ))}
      </div>
      <div class="row gap">
        <input class="inp" placeholder="Naya karigar naam" value={txt} onInput={(e) => setTxt(e.target.value)} />
        <button class="btn" disabled={!txt.trim()} onClick={() => pick(txt)}>Add</button>
      </div>
      {allowLater ? (
        <button class="btn ghost full" onClick={() => pick('')}>Naam baad mein daalunga</button>
      ) : null}
    </Sheet>
  );
}

// ---------------------------------------------------------------- queue (karigar free hai?)
export function KarigarQueue() {
  const s = useStore();
  const [sel, setSel] = useState(null);
  const waiting = s.orders.filter((o) => o.status === 'new').sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
  const placed = s.orders.filter((o) => o.status === 'placed');
  const byK = {};
  placed.forEach((o) => {
    const k = o.karigar || 'Naam nahi daala';
    (byK[k] = byK[k] || []).push(o);
  });

  const give = (karigar) => {
    const id = sel;
    setSel(null);
    update((st) => {
      const o = st.orders.find((x) => x.id === id);
      if (!o) return;
      o.status = 'placed';
      o.karigar = karigar;
      o.placedAt = Date.now();
      o.history = [...(o.history || []), { status: 'placed', at: Date.now(), note: karigar }];
      o.updatedAt = Date.now();
    });
    toast(karigar ? `Order ${karigar} ko diya ✅` : 'Order laga diya ✅');
  };

  return (
    <div class="page">
      <Header title="Karigar free hai?" sub="Ye order sabse pehle lagao — due date ke hisaab se" onBack={() => nav.back()} />
      {waiting.length ? (
        <div class="list">
          {waiting.map((o, i) => {
            const dl = dueLabel(o.dueDate);
            return (
              <div class="qcard">
                <span class={`qnum tone-${dl.tone}`}>{i + 1}</span>
                <div class="q-m" onClick={() => nav.push('order', { id: o.id })}>
                  <b>{o.party}</b>
                  <span class="muted">{(o.details || '').split('\n')[0]}</span>
                  <span class="oc-b">
                    {o.material ? <Badge tone="metal">{o.material}</Badge> : null}
                    <Badge tone={dl.tone}>{dl.text}</Badge>
                  </span>
                </div>
                <button class="btn sm" onClick={() => setSel(o.id)}>Lagao</button>
              </div>
            );
          })}
        </div>
      ) : (
        <Empty icon="check" text="Koi order lagana baaki nahi. Sab karigar ke paas ya ready hain." />
      )}

      {Object.keys(byK).length ? (
        <Section title="Abhi kaun kya bana raha hai">
          {Object.entries(byK).map(([k, os]) => (
            <div class="kload">
              <div class="row between">
                <b>{k}</b>
                <span class="muted small">{os.length} order</span>
              </div>
              {os.sort((a, b) => a.dueDate.localeCompare(b.dueDate)).map((o) => (
                <OrderCard o={o} compact />
              ))}
            </div>
          ))}
        </Section>
      ) : null}
      <KarigarSheet open={!!sel} onClose={() => setSel(null)} onPick={give} />
    </div>
  );
}

// ---------------------------------------------------------------- form
function blankOrder(s) {
  return {
    id: null,
    party: '',
    phone: '',
    partyPhoto: null,
    photos: [],
    material: s.settings.materials[0] || '',
    details: '',
    orderDate: today(),
    dueDate: '',
    karigar: '',
    status: 'new',
    reminders: defaultReminders(s.settings),
  };
}

export function OrderForm({ params }) {
  const s = useStore();
  const existing = params.id ? s.orders.find((o) => o.id === params.id) : null;
  const [f, setF] = useState(() => (existing ? JSON.parse(JSON.stringify(existing)) : { ...blankOrder(s), ...(params.prefill || {}) }));
  const [otherMat, setOtherMat] = useState(existing && existing.material && !s.settings.materials.includes(existing.material) ? existing.material : '');
  const [kOpen, setKOpen] = useState(false);
  const [remOpen, setRemOpen] = useState(null);
  const [sugOpen, setSugOpen] = useState(false);
  const [viewer, setViewer] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [cPerm, setCPerm] = useState('granted');
  const [multi, setMulti] = useState(null);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    if (!isNative) return;
    contactsPermission(false).then((p) => {
      setCPerm(p);
      if (p === 'granted') loadContacts().then(setContacts);
    });
  }, []);
  const askContacts = async () => {
    const rows = await loadContacts({ request: true, force: true });
    setContacts(rows);
    const p = await contactsPermission(false);
    setCPerm(p);
    if (p !== 'granted') say('Phone book ki permission nahi mili.\n\nPhone Settings → Apps → Project 40 → Permissions → Contacts → Allow karo, phir app dobara kholo.');
  };
  const onPartyFocus = () => {
    setSugOpen(true);
    if (isNative && cPerm === 'prompt' && !contacts.length) askContacts();
  };
  const useContact = (c) => {
    setF((x) => ({ ...x, party: c.name, phone: c.number || x.phone }));
    setSugOpen(false);
  };
  const openPicker = async () => {
    const rows = await pickContact();
    if (!rows || !rows.length) return;
    if (rows.length === 1) useContact(rows[0]);
    else setMulti(rows);
  };
  const cSugg = f.party.trim().length >= 2 ? searchContacts(contacts, f.party, 20) : [];

  const sugg = f.party.trim().length >= 1 ? s.parties.filter((p) => p.name.toLowerCase().includes(f.party.trim().toLowerCase()) && p.name !== f.party).slice(0, 5) : [];

  const addPhoto = async (src, which) => {
    const d = await takePhoto(src);
    if (!d) return;
    const id = await saveImage(d);
    if (which === 'party') set('partyPhoto', id);
    else setF((x) => ({ ...x, photos: [...(x.photos || []), id] }));
  };

  const saveIt = async () => {
    if (!f.party.trim()) return toast('Party ka naam daalo');
    if (!f.dueDate) return toast('Due date daalo');
    const material = otherMat.trim() || f.material;
    let savedId = f.id;
    update((st) => {
      const now = Date.now();
      if (f.id) {
        const i = st.orders.findIndex((o) => o.id === f.id);
        const prev = st.orders[i];
        const o = { ...f, material, updatedAt: now };
        if (prev.status !== o.status) {
          o.history = [...(o.history || []), { status: o.status, at: now }];
          if (o.status === 'delivered') o.deliveredAt = now;
        }
        st.orders[i] = o;
      } else {
        savedId = uid();
        st.orders.push({ ...f, id: savedId, material, createdAt: now, updatedAt: now, history: [{ status: f.status, at: now }] });
      }
      upsertParty(st, { name: f.party, phone: f.phone, photo: f.partyPhoto });
    });
    toast(existing ? 'Order update ho gaya' : 'Order save ho gaya ✅');
    if ((await notifPermission()) === 'prompt' || (await notifPermission()) === 'prompt-with-rationale') await askNotifPermission();
    if (existing) nav.back();
    else nav.replace('order', { id: savedId });
  };

  const quick = [7, 10, 15, 21, 30];
  return (
    <div class="page form">
      <Header title={existing ? 'Order edit' : 'Naya order'} onBack={() => nav.back()} />

      <Field label="Party ka naam *" hint={isNative && cPerm !== 'granted' ? null : (isNative ? 'Naam likhte hi phone book se number aa jayega' : null)}>
        <div class="ac">
          <div class="row gap">
            <input class="inp" value={f.party} placeholder="Naam likho — jaise Ashok ji" onFocus={onPartyFocus} onInput={(e) => { set('party', e.target.value); setSugOpen(true); }} onBlur={() => setTimeout(() => setSugOpen(false), 180)} />
            {isNative ? <button type="button" class="btn sq" onClick={openPicker} aria-label="Phone book"><Icon name="book" /></button> : null}
          </div>
          {sugOpen && (sugg.length || cSugg.length) ? (
            <div class="ac-list">
              {sugg.length ? <div class="ac-h">Purani parties</div> : null}
              {sugg.map((p) => (
                <button onMouseDown={(e) => e.preventDefault()} onClick={() => { setF((x) => ({ ...x, party: p.name, phone: p.phone || x.phone, partyPhoto: p.photo || x.partyPhoto })); setSugOpen(false); }}>
                  <Thumb id={p.photo} name={p.name} size={30} round /> <span>{p.name}</span> <span class="muted small">{p.phone}</span>
                </button>
              ))}
              {cSugg.length ? <div class="ac-h">📇 Phone book</div> : null}
              {cSugg.map((c) => (
                <button onMouseDown={(e) => e.preventDefault()} onClick={() => useContact(c)}>
                  <Thumb name={c.name} size={30} round /> <span>{c.name}</span> <span class="muted small">{c.number}</span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
        {isNative && cPerm !== 'granted' ? (
          <button type="button" class="link left" onClick={askContacts}>📇 Phone book se naam dhoondhne ke liye permission do</button>
        ) : null}
      </Field>

      <Field label="Phone number">
        <input class="inp" type="tel" inputMode="tel" value={f.phone} placeholder="98xxxxxxxx" onInput={(e) => set('phone', e.target.value)} />
      </Field>

      <div class="field">
        <span class="field-l">Party / order ki photo</span>
        <div class="photo-row">
          <div class="pp">
            <Thumb id={f.partyPhoto} name={f.party} size={64} round onClick={() => f.partyPhoto && setViewer(f.partyPhoto)} />
            <span class="muted small">Party</span>
            <div class="row gap-s">
              <button class="mini" onClick={() => addPhoto('camera', 'party')}><Icon name="camera" size={16} /></button>
              <button class="mini" onClick={() => addPhoto('gallery', 'party')}><Icon name="image" size={16} /></button>
              {f.partyPhoto ? <button class="mini" onClick={() => set('partyPhoto', null)}><Icon name="x" size={16} /></button> : null}
            </div>
          </div>
          <div class="pgrid">
            {(f.photos || []).map((id) => (
              <div class="pg-i">
                <Img id={id} onClick={() => setViewer(id)} />
                <button class="pg-x" onClick={() => { setF((x) => ({ ...x, photos: x.photos.filter((p) => p !== id) })); if (!existing || !(existing.photos || []).includes(id)) deleteImage(id); }}>
                  <Icon name="x" size={14} />
                </button>
              </div>
            ))}
            <button class="pg-add" onClick={() => addPhoto('camera', 'design')}><Icon name="camera" /><span>Design</span></button>
            <button class="pg-add" onClick={() => addPhoto('gallery', 'design')}><Icon name="image" /><span>Gallery</span></button>
          </div>
        </div>
      </div>

      <div class="field">
        <span class="field-l">Material / touch</span>
        <div class="chips wrap">
          {s.settings.materials.map((m) => (
            <Chip active={!otherMat && f.material === m} onClick={() => { setOtherMat(''); set('material', m); }}>{m}</Chip>
          ))}
        </div>
        <input class="inp" placeholder="Ya kuch aur likho (jaise 92, Copper…)" value={otherMat} onInput={(e) => setOtherMat(e.target.value)} />
      </div>

      <Field label="Order details" hint="Kya banana hai, kitne piece, weight, size, design no…">
        <textarea class="inp" rows={4} value={f.details} placeholder="Jaise: 4 pendant set, Naka design, approx 12 gm each" onInput={(e) => set('details', e.target.value)} />
      </Field>

      <div class="two">
        <Field label="Order date">
          <input class="inp" type="date" value={f.orderDate} onInput={(e) => set('orderDate', e.target.value)} />
        </Field>
        <Field label="Due date *">
          <input class="inp" type="date" value={f.dueDate} onInput={(e) => set('dueDate', e.target.value)} />
        </Field>
      </div>
      <div class="chips scroll-x">
        {quick.map((n) => (
          <Chip active={f.dueDate === addDays(f.orderDate || today(), n)} onClick={() => set('dueDate', addDays(f.orderDate || today(), n))}>+{n} din</Chip>
        ))}
      </div>

      <div class="field">
        <span class="field-l">Karigar <span class="muted">(baad mein bhi daal sakte ho)</span></span>
        <button class="inp left" onClick={() => setKOpen(true)}>{f.karigar || <span class="muted">Abhi nahi — tap karke choose karo</span>}</button>
      </div>

      {existing ? (
        <div class="field">
          <span class="field-l">Status</span>
          <div class="chips wrap">
            {STATUS_ORDER.map((st) => (
              <Chip active={f.status === st} tone={STATUS[st].tone} onClick={() => set('status', st)}>{STATUS[st].label}</Chip>
            ))}
          </div>
        </div>
      ) : null}

      <div class="field">
        <span class="field-l"><Icon name="bell" size={16} /> Reminders</span>
        <div class="rem-list">
          {(f.reminders || []).map((r, i) => {
            const at = f.dueDate ? reminderFireTime(f, r) : null;
            const past = at && at < new Date();
            return (
              <div class={`rem ${r.on === false ? 'off' : ''} ${past ? 'past' : ''}`}>
                <button class="tog" onClick={() => setF((x) => ({ ...x, reminders: x.reminders.map((y, j) => (j === i ? { ...y, on: y.on === false } : y)) }))}>
                  <span class={`sw ${r.on === false ? '' : 'on'}`} />
                </button>
                <span class="rem-t">
                  {reminderLabel(r)}
                  {at ? <span class="muted small"> → {at.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}, {fmtTime(r.time)}{past ? ' (beet gaya)' : ''}</span> : <span class="muted small"> · {fmtTime(r.time)}</span>}
                </span>
                <button class="mini" onClick={() => setF((x) => ({ ...x, reminders: x.reminders.filter((_, j) => j !== i) }))}><Icon name="x" size={16} /></button>
              </div>
            );
          })}
        </div>
        <div class="row gap">
          <button class="btn ghost" onClick={() => setRemOpen('before')}><Icon name="plus" size={16} /> X din pehle</button>
          <button class="btn ghost" onClick={() => setRemOpen('at')}><Icon name="cal" size={16} /> Date & time</button>
        </div>
      </div>

      <div class="sticky-save">
        <button class="btn primary full" onClick={saveIt}>{existing ? 'Update karo' : 'Order save karo'}</button>
      </div>

      <KarigarSheet open={kOpen} onClose={() => setKOpen(false)} current={f.karigar} onPick={(k) => { set('karigar', k); setKOpen(false); if (k && f.status === 'new') set('status', 'placed'); }} />
      <Sheet open={!!multi} onClose={() => setMulti(null)} title="Kaunsa number?">
        {(multi || []).map((c) => (
          <button class="wa-opt" onClick={() => { useContact(c); setMulti(null); }}><b>{c.number}</b><span class="muted small">{c.name}</span></button>
        ))}
      </Sheet>
      <AddReminderSheet kind={remOpen} onClose={() => setRemOpen(null)} defTime={s.settings.reminderTime} dueDate={f.dueDate} onAdd={(r) => { setF((x) => ({ ...x, reminders: [...(x.reminders || []), r] })); setRemOpen(null); }} />
      <PhotoViewer id={viewer} onClose={() => setViewer(null)} />
    </div>
  );
}

function AddReminderSheet({ kind, onClose, onAdd, defTime, dueDate }) {
  const [days, setDays] = useState(3);
  const [time, setTime] = useState(defTime || '10:00');
  const [day, setDay] = useState(dueDate ? addDays(dueDate, -1) : today());
  return (
    <Sheet open={!!kind} onClose={onClose} title={kind === 'at' ? 'Kisi bhi date/time par reminder' : 'Due date se kitne din pehle?'}>
      {kind === 'before' ? (
        <>
          <div class="chips wrap">
            {[0, 1, 2, 3, 4, 5, 7, 10].map((n) => (
              <Chip active={days === n} onClick={() => setDays(n)}>{n === 0 ? 'Due ke din' : `${n} din`}</Chip>
            ))}
          </div>
          <Field label="Ya number likho">
            <input class="inp" type="number" min="0" max="60" value={days} onInput={(e) => setDays(Math.max(0, Number(e.target.value) || 0))} />
          </Field>
        </>
      ) : (
        <Field label="Date">
          <input class="inp" type="date" value={day} onInput={(e) => setDay(e.target.value)} />
        </Field>
      )}
      <Field label="Time">
        <input class="inp" type="time" value={time} onInput={(e) => setTime(e.target.value)} />
      </Field>
      <button
        class="btn primary full"
        onClick={() => onAdd(kind === 'at' ? { id: uid(), kind: 'at', day, time, on: true } : { id: uid(), kind: 'before', days, time, on: true })}
      >
        Reminder add karo
      </button>
    </Sheet>
  );
}

// ---------------------------------------------------------------- detail
export function OrderDetail({ params }) {
  const s = useStore();
  const o = s.orders.find((x) => x.id === params.id);
  const [kOpen, setKOpen] = useState(false);
  const [waOpen, setWaOpen] = useState(false);
  const [viewer, setViewer] = useState(null);
  if (!o) return (
    <div class="page"><Header title="Order" onBack={() => nav.back()} /><Empty text="Ye order mil nahi raha (shayad delete ho gaya)." /></div>
  );

  const idx = STATUS_ORDER.indexOf(o.status);
  const setStatus = (st, extra = {}) =>
    update((S) => {
      const x = S.orders.find((y) => y.id === o.id);
      x.status = st;
      Object.assign(x, extra);
      x.updatedAt = Date.now();
      if (st === 'delivered') x.deliveredAt = Date.now();
      if (st === 'placed' && !x.placedAt) x.placedAt = Date.now();
      x.history = [...(x.history || []), { status: st, at: Date.now(), note: extra.karigar || '' }];
    });

  const next = () => {
    if (o.status === 'new') return setKOpen(true);
    if (o.status === 'placed') { setStatus('ready'); toast('Ready mark kiya ✅'); return; }
    if (o.status === 'ready') { setStatus('delivered'); toast('Delivered 🎉'); }
  };
  const nextLabel = { new: 'Karigar ko do →', placed: 'Ready ho gaya ✓', ready: 'Deliver ho gaya ✓' }[o.status];
  const dl = o.dueDate ? dueLabel(o.dueDate) : null;
  const firm = s.settings.firm;
  const msgs = [
    { t: 'Order confirm', m: `Namaste ${o.party} ji 🙏\nAapka order note kar liya hai:\n${o.details || ''}\nMaterial: ${o.material || ''}\nDelivery: ${fmtDay(o.dueDate, { weekday: true })}\n\n— ${firm}` },
    { t: 'Order ready', m: `Namaste ${o.party} ji 🙏\nAapka order taiyaar hai:\n${o.details || ''}\nJab suvidha ho, mangwa lijiye.\n\n— ${firm}` },
    { t: 'Thoda time chahiye', m: `Namaste ${o.party} ji 🙏\nAapke order (${(o.details || '').split('\n')[0]}) mein thoda samay aur lagega. Jaldi se jaldi bhijwa denge.\n\n— ${firm}` },
    { t: 'Sirf chat kholo', m: '' },
  ];
  const shareKarigar = async () => {
    const img = (o.photos || [])[0] ? await getImage(o.photos[0]) : null;
    const txt = `Order: ${o.party}\n${o.details || ''}\nMaterial: ${o.material || ''}\nDue: ${fmtDay(o.dueDate, { weekday: true })}`;
    shareText('Order details', txt, img);
  };
  const del = async () => {
    if (!(await ask('Ye order delete karna hai? Wapas nahi aayega.', 'Delete'))) return;
    const imgs = [...(o.photos || [])];
    update((S) => (S.orders = S.orders.filter((x) => x.id !== o.id)));
    imgs.forEach(deleteImage);
    nav.back();
    toast('Order delete ho gaya');
  };

  const now = new Date();
  return (
    <div class="page">
      <Header
        title={o.party}
        sub={o.phone || ''}
        onBack={() => nav.back()}
        right={<button class="icon-btn" onClick={() => nav.push('orderForm', { id: o.id })} aria-label="Edit"><Icon name="edit" /></button>}
      />

      <div class="od-top">
        <Thumb id={o.partyPhoto} name={o.party} size={72} round onClick={() => o.partyPhoto && setViewer(o.partyPhoto)} />
        <div class="od-acts">
          <button class="act" disabled={!o.phone} onClick={() => call(o.phone)}><Icon name="phone" /><span>Call</span></button>
          <button class="act wa" onClick={() => setWaOpen(true)}><WaIcon /><span>WhatsApp</span></button>
          <button class="act" onClick={shareKarigar}><Icon name="share" /><span>Karigar ko bhejo</span></button>
        </div>
      </div>

      <div class="stepper">
        {STATUS_ORDER.map((st, i) => (
          <div class={`step ${i <= idx ? 'done' : ''} ${i === idx ? 'cur' : ''}`}>
            <span class="dot">{i < idx ? <Icon name="check" size={12} stroke={3} /> : i + 1}</span>
            <span class="lbl">{STATUS[st].short}</span>
          </div>
        ))}
      </div>
      {nextLabel ? <button class="btn primary full" onClick={next}>{nextLabel}</button> : <p class="center muted">Order poora ho gaya 🎉</p>}

      <div class="kv">
        <div><span>Due date</span><b>{fmtDay(o.dueDate, { weekday: true })} {o.status !== 'delivered' && dl ? <Badge tone={dl.tone}>{dl.text}</Badge> : null}</b></div>
        <div><span>Material</span><b>{o.material || '—'}</b></div>
        <div><span>Order date</span><b>{fmtDay(o.orderDate)}</b></div>
        <div onClick={() => setKOpen(true)} class="tap"><span>Karigar</span><b>{o.karigar || <span class="muted">Abhi nahi daala — tap karo</span>}</b></div>
      </div>

      {o.details ? (
        <Section title="Details"><p class="pre">{o.details}</p></Section>
      ) : null}

      {(o.photos || []).length ? (
        <Section title="Photos">
          <div class="pgrid big">{o.photos.map((id) => <div class="pg-i"><Img id={id} onClick={() => setViewer(id)} /></div>)}</div>
        </Section>
      ) : null}

      <Section title="Reminders" action={<button class="link" onClick={() => nav.push('orderForm', { id: o.id })}>Badlo</button>}>
        {(o.reminders || []).length ? (
          (o.reminders || []).map((r) => {
            const at = reminderFireTime(o, r);
            const past = !at || at < now || o.status === 'delivered';
            return (
              <div class={`rem ro ${past ? 'past' : ''} ${r.on === false ? 'off' : ''}`}>
                <Icon name="bell" size={16} />
                <span class="rem-t">{reminderLabel(r)}{at ? <span class="muted small"> → {at.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}, {fmtTime(r.time)}</span> : null}</span>
                <span class="muted small">{r.on === false ? 'band' : past ? 'ho gaya' : 'set ✓'}</span>
              </div>
            );
          })
        ) : (
          <p class="muted">Koi reminder nahi.</p>
        )}
      </Section>

      <Section title="History">
        <div class="hist">
          {(o.history || []).map((h) => (
            <div><span class="dot" /> <b>{STATUS[h.status] ? STATUS[h.status].label : h.status}</b>{h.note ? ` · ${h.note}` : ''} <span class="muted small">{new Date(h.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span></div>
          ))}
        </div>
      </Section>

      <button class="btn danger ghost full" onClick={del}><Icon name="trash" size={16} /> Order delete karo</button>

      <KarigarSheet open={kOpen} onClose={() => setKOpen(false)} current={o.karigar} onPick={(k) => {
        setKOpen(false);
        if (o.status === 'new') { setStatus('placed', { karigar: k }); toast(k ? `${k} ko diya ✅` : 'Order laga diya ✅'); }
        else update((S) => { const x = S.orders.find((y) => y.id === o.id); x.karigar = k; x.updatedAt = Date.now(); });
      }} />
      <Sheet open={waOpen} onClose={() => setWaOpen(false)} title={`WhatsApp — ${o.party}`}>
        {!o.phone ? <p class="muted small">Phone number nahi hai — WhatsApp mein contact choose karna padega.</p> : null}
        {msgs.map((m) => (
          <button class="wa-opt" onClick={() => { setWaOpen(false); whatsapp(o.phone, m.m); }}>
            <b>{m.t}</b>
            {m.m ? <span class="muted small">{m.m.split('\n').slice(0, 2).join(' ')}</span> : null}
          </button>
        ))}
      </Sheet>
      <PhotoViewer id={viewer} onClose={() => setViewer(null)} />
    </div>
  );
}

// ---------------------------------------------------------------- parties
export function Parties() {
  const s = useStore();
  const [q, setQ] = useState('');
  const list = s.parties
    .filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()) || (p.phone || '').includes(q))
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div class="page">
      <Header title="Parties" sub={`${s.parties.length} customers`} onBack={() => nav.back()} />
      <input class="search" placeholder="Naam ya phone…" value={q} onInput={(e) => setQ(e.target.value)} />
      <div class="list">
        {list.length ? list.map((p) => {
          const os = s.orders.filter((o) => o.party.trim().toLowerCase() === p.name.trim().toLowerCase());
          const act = os.filter((o) => o.status !== 'delivered').length;
          return (
            <div class="prow">
              <Thumb id={p.photo} name={p.name} size={46} round />
              <div class="grow" onClick={() => nav.push('party', { id: p.id })}>
                <b>{p.name}</b>
                <span class="muted small">{p.phone || 'No phone'} · {os.length} orders{act ? ` · ${act} chalu` : ''}</span>
              </div>
              {p.phone ? <button class="icon-btn" onClick={() => call(p.phone)}><Icon name="phone" size={20} /></button> : null}
              {p.phone ? <button class="icon-btn wa-c" onClick={() => whatsapp(p.phone, '')}><WaIcon size={20} /></button> : null}
            </div>
          );
        }) : <Empty icon="users" text="Jab aap order daaloge, party yahan apne aap aa jayegi." />}
      </div>
    </div>
  );
}

export function PartyDetail({ params }) {
  const s = useStore();
  const p = s.parties.find((x) => x.id === params.id);
  if (!p) return <div class="page"><Header title="Party" onBack={() => nav.back()} /></div>;
  const os = s.orders.filter((o) => o.party.trim().toLowerCase() === p.name.trim().toLowerCase()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const changePhoto = async () => {
    const d = await takePhoto('prompt');
    if (!d) return;
    const id = await saveImage(d);
    update((S) => { S.parties.find((x) => x.id === p.id).photo = id; });
  };
  const editPhone = async () => {
    const v = await askText('Phone number', p.phone || '');
    if (v == null) return;
    update((S) => { S.parties.find((x) => x.id === p.id).phone = v.trim(); });
  };
  return (
    <div class="page">
      <Header title={p.name} sub={p.phone} onBack={() => nav.back()} />
      <div class="od-top">
        <Thumb id={p.photo} name={p.name} size={72} round onClick={changePhoto} />
        <div class="od-acts">
          <button class="act" disabled={!p.phone} onClick={() => call(p.phone)}><Icon name="phone" /><span>Call</span></button>
          <button class="act wa" onClick={() => whatsapp(p.phone, '')}><WaIcon /><span>WhatsApp</span></button>
          <button class="act" onClick={editPhone}><Icon name="edit" /><span>Phone badlo</span></button>
        </div>
      </div>
      <button class="btn primary full" onClick={() => nav.push('orderForm', { prefill: { party: p.name, phone: p.phone, partyPhoto: p.photo } })}>
        <Icon name="plus" size={18} /> Is party ka naya order
      </button>
      <Section title={`Orders (${os.length})`}>
        <div class="list">{os.map((o) => <OrderCard o={o} />)}</div>
      </Section>
    </div>
  );
}

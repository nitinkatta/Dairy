import { useEffect, useState } from 'preact/hooks';
import { useImage } from './store.js';

// ---------- icons (stroke, 24px) ----------
const P = {
  home: 'M3 10.5 12 3l9 7.5M5 9.5V21h5v-6h4v6h5V9.5',
  biz: 'M3 8h18v12H3zM8 8V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v3M3 13h18',
  leaf: 'M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19l7-7',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  plus: 'M12 5v14M5 12h14',
  back: 'M15 18l-6-6 6-6',
  chev: 'M9 18l6-6-6-6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6 6l12 12M18 6 6 18',
  phone: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z',
  camera: 'M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  image: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15.5 9.5a1.5 1.5 0 1 0 0-.01',
  bell: 'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5',
  list: 'M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01',
  cal: 'M3 5h18v16H3zM16 3v4M8 3v4M3 10h18',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8z',
  share: 'M4 12v8h16v-8M16 6l-4-4-4 4M12 2v13',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
  user: 'M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10z',
  users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  flag: 'M4 22V4M4 4h13l-2 4 2 4H4',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  dumbbell: 'M6 6v12M18 6v12M3 9v6M21 9v6M6 12h12',
  download: 'M4 17v3h16v-3M12 3v12M7 10l5 5 5-5',
  upload: 'M4 17v3h16v-3M12 15V3M7 8l5-5 5 5',
  hammer: 'M15 12l-8.5 8.5a2.1 2.1 0 0 1-3-3L12 9M17.6 15.6 22 11.2 13.5 2.7 9.1 7.1z',
  target: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  sparkle: 'M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  paste: 'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 2h6v4H9z',
};

export function Icon({ name, size = 22, stroke = 1.8, cls = '' }) {
  return (
    <svg class={`ic ${cls}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={stroke} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={P[name] || ''} />
    </svg>
  );
}

export function WaIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.2-.3-.2-.5-.3z" />
    </svg>
  );
}

// ---------- layout ----------
export function Header({ title, sub, onBack, right }) {
  return (
    <header class="hdr">
      {onBack ? (
        <button class="icon-btn" onClick={onBack} aria-label="Back">
          <Icon name="back" />
        </button>
      ) : null}
      <div class="hdr-t">
        <h1>{title}</h1>
        {sub ? <p class="muted small">{sub}</p> : null}
      </div>
      {right || null}
    </header>
  );
}

export function Section({ title, action, children, cls = '' }) {
  return (
    <section class={`sec ${cls}`}>
      {title || action ? (
        <div class="sec-h">
          <h2>{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Empty({ icon = 'sparkle', text, children }) {
  return (
    <div class="empty">
      <Icon name={icon} size={28} />
      <p>{text}</p>
      {children}
    </div>
  );
}

export function Chip({ active, onClick, children, tone }) {
  return (
    <button type="button" class={`chip ${active ? 'on' : ''} ${tone ? 'tone-' + tone : ''}`} onClick={onClick}>
      {children}
    </button>
  );
}

export function Badge({ tone = 'ok', children }) {
  return <span class={`badge tone-${tone}`}>{children}</span>;
}

export function Field({ label, hint, children }) {
  return (
    <label class="field">
      <span class="field-l">{label}</span>
      {children}
      {hint ? <span class="field-h">{hint}</span> : null}
    </label>
  );
}

export function Check({ on, onClick, label, sub, icon, right }) {
  return (
    <button type="button" class={`check ${on ? 'on' : ''}`} onClick={onClick}>
      <span class="box">{on ? <Icon name="check" size={16} stroke={2.6} /> : null}</span>
      {icon ? <span class="emo">{icon}</span> : null}
      <span class="check-t">
        <span class="check-l">{label}</span>
        {sub ? <span class="check-s">{sub}</span> : null}
      </span>
      {right || null}
    </button>
  );
}

export function Thumb({ id, name, size = 52, round = false, onClick }) {
  const src = useImage(id);
  const initials = (name || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <span class={`thumb ${round ? 'round' : ''}`} style={{ width: size, height: size }} onClick={onClick}>
      {src ? <img src={src} alt="" /> : <span class="ini">{initials}</span>}
    </span>
  );
}

export function Img({ id, cls = '', onClick }) {
  const src = useImage(id);
  if (!src) return <div class={`img-ph ${cls}`} />;
  return <img class={cls} src={src} alt="" onClick={onClick} />;
}

// ---------- modal sheet ----------
export function Sheet({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return;
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open]);
  if (!open) return null;
  return (
    <div class="sheet-bg" onClick={onClose}>
      <div class="sheet" onClick={(e) => e.stopPropagation()}>
        <div class="sheet-grab" />
        {title ? <h3 class="sheet-t">{title}</h3> : null}
        {children}
      </div>
    </div>
  );
}

// ---------- full-screen photo viewer ----------
export function PhotoViewer({ id, onClose }) {
  const src = useImage(id);
  if (!id) return null;
  return (
    <div class="viewer" onClick={onClose}>
      {src ? <img src={src} alt="" /> : null}
      <button class="icon-btn viewer-x" aria-label="Close"><Icon name="x" /></button>
    </div>
  );
}

// ---------- toast ----------
let toastSet = null;
export function toast(msg) {
  toastSet && toastSet(msg);
}
export function ToastHost() {
  const [msg, setMsg] = useState(null);
  useEffect(() => {
    toastSet = (m) => {
      setMsg(m);
      clearTimeout(toastSet._t);
      toastSet._t = setTimeout(() => setMsg(null), 2200);
    };
    return () => (toastSet = null);
  }, []);
  return msg ? <div class="toast">{msg}</div> : null;
}

export function Ring({ value, max, size = 54, label }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const pct = max ? Math.min(1, value / max) : 0;
  return (
    <span class="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} class="ring-bg" />
        <circle cx={size / 2} cy={size / 2} r={r} class="ring-fg" stroke-dasharray={c} stroke-dashoffset={c * (1 - pct)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <span class="ring-l">{label != null ? label : `${value}/${max}`}</span>
    </span>
  );
}

// ---------- in-app dialogs (replace browser confirm/prompt/alert) ----------
let dlgSet = null;
function openDialog(d) {
  return new Promise((resolve) => {
    if (!dlgSet) return resolve(d.kind === 'prompt' ? null : d.kind === 'confirm' ? false : undefined);
    dlgSet({ ...d, resolve });
  });
}
export const ask = (msg, okText = 'Haan') => openDialog({ kind: 'confirm', msg, okText });
export const askText = (msg, value = '') => openDialog({ kind: 'prompt', msg, value });
export const say = (msg) => openDialog({ kind: 'alert', msg });

export function DialogHost() {
  const [d, setD] = useState(null);
  const [val, setVal] = useState('');
  useEffect(() => {
    dlgSet = (x) => { setVal(x.value || ''); setD(x); };
    return () => (dlgSet = null);
  }, []);
  if (!d) return null;
  const close = (v) => { d.resolve(v); setD(null); };
  const cancelV = d.kind === 'prompt' ? null : d.kind === 'confirm' ? false : undefined;
  return (
    <div class="sheet-bg dlg-bg" onClick={() => close(cancelV)}>
      <div class="dlg" onClick={(e) => e.stopPropagation()}>
        <p class="dlg-m">{d.msg}</p>
        {d.kind === 'prompt' ? (
          <input class="inp" autoFocus value={val} onInput={(e) => setVal(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && close(val)} />
        ) : null}
        <div class="row gap">
          {d.kind !== 'alert' ? <button class="btn ghost fl1" onClick={() => close(cancelV)}>Nahi</button> : null}
          <button class={`btn fl1 ${/delete|hata/i.test(d.msg) ? 'del' : 'primary'}`} onClick={() => close(d.kind === 'prompt' ? val : d.kind === 'confirm' ? true : undefined)}>
            {d.kind === 'alert' ? 'Theek hai' : d.okText || 'Haan'}
          </button>
        </div>
      </div>
    </div>
  );
}

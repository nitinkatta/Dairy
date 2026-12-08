// App state: one JSON object kept in IndexedDB, photos stored separately.
import { useEffect, useState } from 'preact/hooks';
import { today, uid } from './date.js';

const DB_NAME = 'project40';
const STORE = 'kv';
let dbp = null;

function db() {
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbp;
}

async function idbGet(key) {
  const d = await db();
  return new Promise((res, rej) => {
    const r = d.transaction(STORE).objectStore(STORE).get(key);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function idbSet(key, val) {
  const d = await db();
  return new Promise((res, rej) => {
    const tx = d.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(val, key);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}
async function idbDel(key) {
  const d = await db();
  return new Promise((res, rej) => {
    const tx = d.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(key);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}
async function idbKeys() {
  const d = await db();
  return new Promise((res, rej) => {
    const r = d.transaction(STORE).objectStore(STORE).getAllKeys();
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

export const DEFAULT_HABITS = [
  { id: 'h_med', name: 'Meditation', icon: '🧘' },
  { id: 'h_mob', name: 'Morning mobility (5–10 min)', icon: '🌅' },
  { id: 'h_yoga', name: 'Mangal Yoga / home routine', icon: '🕉️' },
  { id: 'h_walk', name: 'Aaram se walk (chhote rounds)', icon: '🚶' },
  { id: 'h_pbf', name: 'Protein wala breakfast', icon: '🥛' },
  { id: 'h_pdn', name: 'Protein wala dinner', icon: '🍛' },
  { id: 'h_water', name: 'Paani 2–3 litre', icon: '💧' },
  { id: 'h_meds', name: 'Medicine / supplements (jaise doctor ne bola)', icon: '💊' },
  { id: 'h_pos', name: 'Ek position mein zyada der nahi baitha', icon: '🪑' },
  { id: 'h_jrnl', name: 'Raat ka journal', icon: '📓' },
  { id: 'h_sleep', name: 'Time par sona (7–9 ghante)', icon: '😴' },
];

export const DEFAULT_STATE = () => ({
  version: 1,
  settings: {
    name: 'Nitin',
    firm: 'JDC – Jodhpur Die Cutting & Jewellers',
    theme: 'paper',
    reminderTime: '10:00',
    defaultReminderDays: [2, 1, 0],
    karigars: [],
    materials: ['916 (22K)', '84 (20K)', '750 (18K)', 'Silver'],
    morning: { on: true, time: '09:00' },
    night: { on: true, time: '21:30' },
    targetDate: '2028-07-30',
    autoBackup: true,
    lastAutoBackup: null,
  },
  orders: [],
  parties: [],
  todos: [],
  bizDiary: [],
  journal: [],
  habits: DEFAULT_HABITS.map((h) => ({ ...h, active: true })),
  habitLog: {},
  checkins: {},
  exerciseLog: {},
  customExercises: [],
  projects: [],
});

let state = null;
let listeners = new Set();
let saveTimer = null;
let changeHooks = new Set();
let ver = 0;

export function getState() {
  return state;
}

export async function loadState() {
  let s = null;
  try {
    s = await idbGet('state');
  } catch (e) {
    console.error('load failed', e);
  }
  state = migrate(s || DEFAULT_STATE());
  return state;
}

function migrate(s) {
  const d = DEFAULT_STATE();
  s.settings = { ...d.settings, ...(s.settings || {}) };
  for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k];
  return s;
}

/** Mutate state inside fn, then persist + re-render. */
export function update(fn) {
  fn(state);
  ver++;
  listeners.forEach((l) => l(ver));
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 40);
  changeHooks.forEach((h) => h());
}

export async function save() {
  clearTimeout(saveTimer);
  try {
    await idbSet('state', state);
  } catch (e) {
    console.error('save failed', e);
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && state) save(); });
  window.addEventListener('pagehide', () => state && save());
}

export function onChange(fn) {
  changeHooks.add(fn);
  return () => changeHooks.delete(fn);
}

export function useStore() {
  const [, setV] = useState(ver);
  useEffect(() => {
    const l = (v) => setV(v);
    listeners.add(l);
    return () => listeners.delete(l);
  }, []);
  return state;
}

// ---------- images ----------
const imgCache = new Map();

export async function saveImage(dataUrl) {
  const id = 'img_' + uid();
  await idbSet(id, dataUrl);
  imgCache.set(id, dataUrl);
  return id;
}
export async function getImage(id) {
  if (!id) return null;
  if (imgCache.has(id)) return imgCache.get(id);
  const v = await idbGet(id);
  if (v) imgCache.set(id, v);
  return v || null;
}
export async function deleteImage(id) {
  if (!id) return;
  imgCache.delete(id);
  try { await idbDel(id); } catch {}
}

export function useImage(id) {
  const [src, setSrc] = useState(imgCache.get(id) || null);
  useEffect(() => {
    let live = true;
    if (!id) { setSrc(null); return; }
    getImage(id).then((v) => live && setSrc(v));
    return () => { live = false; };
  }, [id]);
  return src;
}

// ---------- backup ----------
export async function exportAll() {
  await save();
  const keys = (await idbKeys()).filter((k) => String(k).startsWith('img_'));
  const used = usedImageIds();
  const images = {};
  for (const k of keys) if (used.has(k)) images[k] = await idbGet(k);
  return JSON.stringify({ app: 'Project 40', exportedAt: new Date().toISOString(), state, images });
}

export async function importAll(text) {
  const data = JSON.parse(text);
  if (!data || !data.state || !Array.isArray(data.state.orders)) throw new Error('Ye Project 40 ki backup file nahi lagti');
  for (const [k, v] of Object.entries(data.images || {})) await idbSet(k, v);
  imgCache.clear();
  state = migrate(data.state);
  await save();
  update(() => {});
}

function usedImageIds() {
  const s = new Set();
  for (const o of state.orders) {
    if (o.partyPhoto) s.add(o.partyPhoto);
    (o.photos || []).forEach((p) => s.add(p));
  }
  for (const p of state.parties) if (p.photo) s.add(p.photo);
  for (const e of state.bizDiary) (e.photos || []).forEach((p) => s.add(p));
  for (const e of state.journal) (e.photos || []).forEach((p) => s.add(p));
  return s;
}

// ---------- domain helpers ----------
export const STATUS = {
  new: { label: 'Lagana baaki', short: 'Lagana hai', tone: 'new' },
  placed: { label: 'Karigar ke paas', short: 'Ban raha', tone: 'placed' },
  ready: { label: 'Taiyaar', short: 'Ready', tone: 'ready' },
  delivered: { label: 'Delivered', short: 'Delivered', tone: 'done' },
};
export const STATUS_ORDER = ['new', 'placed', 'ready', 'delivered'];

export function activeOrders(s = state) {
  return s.orders.filter((o) => o.status !== 'delivered');
}

export function upsertParty(s, { name, phone, photo }) {
  const key = (name || '').trim().toLowerCase();
  if (!key) return;
  let p = s.parties.find((x) => x.name.trim().toLowerCase() === key);
  if (!p) {
    p = { id: uid(), name: name.trim(), phone: phone || '', photo: photo || null };
    s.parties.push(p);
  } else {
    if (phone) p.phone = phone;
    if (photo) p.photo = photo;
  }
}

export function todaysTodos(s = state, cat = null) {
  const t = today();
  return s.todos
    .filter((x) => (!cat || x.cat === cat))
    .filter((x) => (!x.done && x.date <= t) || (x.done && x.doneDate === t) || x.date === t)
    .sort((a, b) => (a.done - b.done) || (a.createdAt - b.createdAt));
}

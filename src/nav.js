// Tiny navigation: one bottom tab + a stack of pushed screens.
import { useEffect, useState } from 'preact/hooks';

let route = { tab: 'home', stack: [] };
const subs = new Set();
const emit = () => {
  subs.forEach((f) => f({ ...route }));
  try { window.scrollTo(0, 0); } catch {}
};

export const nav = {
  push(name, params = {}) {
    route = { ...route, stack: [...route.stack, { name, params, key: Date.now() + Math.random() }] };
    emit();
  },
  replace(name, params = {}) {
    const st = route.stack.slice(0, -1);
    route = { ...route, stack: [...st, { name, params, key: Date.now() + Math.random() }] };
    emit();
  },
  back() {
    if (route.stack.length) {
      route = { ...route, stack: route.stack.slice(0, -1) };
      emit();
      return true;
    }
    if (route.tab !== 'home') {
      route = { tab: 'home', stack: [] };
      emit();
      return true;
    }
    return false;
  },
  tab(t) {
    route = { tab: t, stack: [] };
    emit();
  },
  open(tab, name, params) {
    route = { tab, stack: name ? [{ name, params: params || {}, key: Date.now() }] : [] };
    emit();
  },
  get() {
    return route;
  },
};

export function useRoute() {
  const [r, setR] = useState(route);
  useEffect(() => {
    subs.add(setR);
    return () => subs.delete(setR);
  }, []);
  return r;
}

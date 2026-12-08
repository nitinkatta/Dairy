// Pure helpers for phone-book search (no native deps, unit-testable).

export function flattenContacts(list) {
  const rows = [];
  for (const c of list || []) {
    const name = (c.name && (c.name.display || [c.name.given, c.name.family].filter(Boolean).join(' '))) || '';
    if (!name) continue;
    const seen = new Set();
    for (const p of c.phones || []) {
      const num = (p.number || '').trim();
      const key = num.replace(/\D/g, '').slice(-10);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      rows.push({ id: c.contactId + ':' + key, name, number: num, lc: name.toLowerCase() });
    }
  }
  rows.sort((a, b) => a.lc.localeCompare(b.lc));
  return rows;
}

export function searchContacts(rows, q, limit = 25) {
  const k = (q || '').trim().toLowerCase();
  if (!k || !rows || !rows.length) return [];
  const digits = k.replace(/\D/g, '');
  const starts = [];
  const wordStarts = [];
  const has = [];
  for (const r of rows) {
    if (digits.length >= 4 && r.number.replace(/\D/g, '').includes(digits)) { has.push(r); continue; }
    if (r.lc.startsWith(k)) starts.push(r);
    else if (r.lc.split(/\s+/).some((w) => w.startsWith(k))) wordStarts.push(r);
    else if (r.lc.includes(k)) has.push(r);
    if (starts.length >= limit) break;
  }
  return [...starts, ...wordStarts, ...has].slice(0, limit);
}

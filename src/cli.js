// Command parser: SET k v [EX seconds], GET, DEL, INCR k [n], TTL, KEYS [pattern], BEGIN, COMMIT, ROLLBACK
const parseVal = (s) => (/^-?\d+(\.\d+)?$/.test(s) ? Number(s) : s);
export function tokenize(line) {
  const out = []; const re = /"((?:[^"\\]|\\.)*)"|(\S+)/g; let m;
  while ((m = re.exec(line))) out.push(m[1] !== undefined ? m[1].replace(/\\(.)/g, '$1') : m[2]);
  return out;
}
export function run(store, line) {
  const [cmd, ...a] = tokenize(line.trim());
  if (!cmd) return '';
  const need = (n) => { if (a.length < n) throw new Error(`${cmd.toUpperCase()} needs ${n} argument${n > 1 ? 's' : ''}`); };
  try {
    switch (cmd.toUpperCase()) {
      case 'SET': { need(2); let ttl = 0; const i = a.findIndex((x) => x.toUpperCase() === 'EX'); if (i > 1) { ttl = Number(a[i + 1]) * 1000; if (!(ttl > 0)) throw new Error('EX needs a positive number'); } return store.set(a[0], parseVal(a[1]), ttl); }
      case 'GET': { need(1); const v = store.get(a[0]); return v === undefined ? '(nil)' : String(v); }
      case 'DEL': need(1); return `(integer) ${a.reduce((n, k) => n + store.del(k), 0)}`;
      case 'INCR': need(1); return `(integer) ${store.incr(a[0], a[1] ? Number(a[1]) : 1)}`;
      case 'TTL': need(1); return `(integer) ${store.ttl(a[0])}`;
      case 'KEYS': { const k = store.keys(a[0] || '*'); return k.length ? k.map((x, i) => `${i + 1}) ${x}`).join('\n') : '(empty)'; }
      case 'BEGIN': return store.begin();
      case 'COMMIT': return `OK (${store.commit()} writes)`;
      case 'ROLLBACK': return store.rollback();
      default: return `ERR unknown command '${cmd}'`;
    }
  } catch (e) { return 'ERR ' + e.message; }
}

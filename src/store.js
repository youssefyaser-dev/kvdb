// In-memory key-value store with TTL, transactions and an append-only log.
export class Store {
  constructor({ now = () => Date.now(), log = null } = {}) {
    this.data = new Map(); this.exp = new Map(); this.now = now; this.log = log; this.tx = null;
  }
  _alive(k) { const e = this.exp.get(k); if (e !== undefined && e <= this.now()) { this.data.delete(k); this.exp.delete(k); return false; } return this.data.has(k); }
  _write(op) {
    if (this.tx) { this.tx.ops.push(op); this._apply(op, this.tx.view); return; }
    this._apply(op, this); if (this.log) this.log.push(op);
  }
  _apply(op, t) {
    const d = t.data, e = t.exp;
    if (op.c === 'set') { d.set(op.k, op.v); if (op.ttl) e.set(op.k, op.at + op.ttl); else e.delete(op.k); }
    else if (op.c === 'del') { d.delete(op.k); e.delete(op.k); }
  }
  get(k) { const t = this.tx ? this.tx.view : this; if (t === this) return this._alive(k) ? this.data.get(k) : undefined; return t._alive(k) ? t.data.get(k) : undefined; }
  set(k, v, ttl = 0) { this._write({ c: 'set', k, v, ttl, at: this.now() }); return 'OK'; }
  del(k) { const had = this.get(k) !== undefined; if (had) this._write({ c: 'del', k }); return had ? 1 : 0; }
  incr(k, by = 1) { const cur = this.get(k); if (cur !== undefined && typeof cur !== 'number') throw new Error('value is not a number'); const n = (cur ?? 0) + by; const t = this.tx ? this.tx.view : this; const e = t.exp.get(k); this._write({ c: 'set', k, v: n, ttl: e ? e - this.now() : 0, at: this.now() }); return n; }
  ttl(k) { const t = this.tx ? this.tx.view : this; if (!t._alive(k)) return -2; const e = t.exp.get(k); return e === undefined ? -1 : Math.ceil((e - this.now()) / 1000); }
  keys(pattern = '*') { const t = this.tx ? this.tx.view : this; const re = new RegExp('^' + pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$'); return [...t.data.keys()].filter((k) => t._alive(k) && re.test(k)).sort(); }
  begin() { if (this.tx) throw new Error('transaction already open'); this.tx = { ops: [], view: { data: new Map(this.data), exp: new Map(this.exp), now: this.now, _alive: Store.prototype._alive } }; return 'OK'; }
  commit() { if (!this.tx) throw new Error('no transaction'); const { ops } = this.tx; this.tx = null; for (const op of ops) { this._apply(op, this); if (this.log) this.log.push(op); } return ops.length; }
  rollback() { if (!this.tx) throw new Error('no transaction'); this.tx = null; return 'OK'; }
  replay(ops) { for (const op of ops) this._apply(op, this); }
  get size() { return this.keys().length; }
}

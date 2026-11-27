import test from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../src/store.js';
import { run, tokenize } from '../src/cli.js';

const clock = () => { let t = 1000; const f = () => t; f.adv = (ms) => (t += ms); return f; };

test('set, get, delete', () => {
  const s = new Store(); s.set('a', 1);
  assert.equal(s.get('a'), 1); assert.equal(s.del('a'), 1); assert.equal(s.del('a'), 0); assert.equal(s.get('a'), undefined);
});

test('keys expire after their ttl', () => {
  const c = clock(), s = new Store({ now: c }); s.set('k', 'v', 5000);
  assert.equal(s.ttl('k'), 5); c.adv(4999); assert.equal(s.get('k'), 'v'); c.adv(2);
  assert.equal(s.get('k'), undefined); assert.equal(s.ttl('k'), -2); assert.equal(s.size, 0);
  s.set('p', 1); assert.equal(s.ttl('p'), -1);
});

test('overwriting a key clears its ttl', () => {
  const c = clock(), s = new Store({ now: c }); s.set('k', 1, 1000); s.set('k', 2); c.adv(5000);
  assert.equal(s.get('k'), 2);
});

test('incr creates, adds and rejects text', () => {
  const s = new Store(); assert.equal(s.incr('n'), 1); assert.equal(s.incr('n', 4), 5);
  s.set('t', 'abc'); assert.throws(() => s.incr('t'), /not a number/);
});

test('transactions are isolated until commit', () => {
  const s = new Store(); s.set('x', 1); s.begin(); s.set('x', 2); s.set('y', 3); s.del('x');
  assert.equal(s.get('x'), undefined); assert.equal(s.get('y'), 3);
  s.rollback(); assert.equal(s.get('x'), 1); assert.equal(s.get('y'), undefined);
  s.begin(); s.set('x', 9); assert.equal(s.commit(), 1); assert.equal(s.get('x'), 9);
  assert.throws(() => s.commit(), /no transaction/);
});

test('log replay rebuilds the same data', () => {
  const log = []; const s = new Store({ log }); s.set('a', 1); s.set('b', 2); s.del('a'); s.begin(); s.set('c', 3); s.commit();
  const r = new Store(); r.replay(log);
  assert.deepEqual(r.keys(), ['b', 'c']); assert.equal(r.get('c'), 3);
});

test('keys pattern', () => {
  const s = new Store(); ['user:1', 'user:2', 'order:1'].forEach((k) => s.set(k, 1));
  assert.deepEqual(s.keys('user:*'), ['user:1', 'user:2']); assert.deepEqual(s.keys('?rder:1'), ['order:1']);
});

test('command line', () => {
  const s = new Store();
  assert.deepEqual(tokenize('SET name "Nour Said"'), ['SET', 'name', 'Nour Said']);
  assert.equal(run(s, 'SET name "Nour Said"'), 'OK'); assert.equal(run(s, 'GET name'), 'Nour Said');
  assert.equal(run(s, 'GET nope'), '(nil)'); assert.equal(run(s, 'INCR hits 3'), '(integer) 3');
  assert.equal(run(s, 'SET a 1 EX 30'), 'OK'); assert.equal(run(s, 'TTL a'), '(integer) 30');
  assert.equal(run(s, 'DEL a name'), '(integer) 2'); assert.match(run(s, 'SET x'), /needs 2 arguments/); assert.match(run(s, 'FLY'), /unknown command/);
  assert.equal(run(s, 'KEYS'), '1) hits');
});

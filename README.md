# Kvdb

A small in-memory key-value store with expiry, transactions and a replayable write log. A browser console lets you type commands and watch the keys change.

![Console](docs/screenshots/console.png)

## Features
- `SET key value [EX seconds]`, `GET`, `DEL`, `INCR key [by]`, `TTL`, `KEYS pattern` (`*` and `?`).
- Expiry is checked on read, so no timers are needed. `TTL` returns -1 for no expiry and -2 for a missing key.
- `BEGIN`, `COMMIT`, `ROLLBACK`: writes inside a transaction are visible only to you until commit.
- Every committed write is appended to a log. `store.replay(log)` rebuilds the same data in a new store.

## Use it from code
```js
import { Store } from './src/store.js';
const log = [];
const db = new Store({ log });
db.set('session:1', 'active', 30000);   // 30 second ttl
db.begin(); db.incr('visits'); db.commit();
const copy = new Store(); copy.replay(log);
```
The clock is injectable (`new Store({ now })`), which is how the tests move time forward without waiting.

![Dark](docs/screenshots/console-dark.png)

## Run and test
```
npm start      # http://localhost:8720
npm test
```
MIT licensed.

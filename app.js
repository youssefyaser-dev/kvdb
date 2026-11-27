import { Store } from './src/store.js';
import { run } from './src/cli.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const log = []; const store = new Store({ log });
const hist = []; let hi = 0;

function paint() {
  $('k1').textContent = store.size; $('k2').textContent = log.length;
  const keys = store.keys();
  $('tbl').querySelector('tbody').innerHTML = keys.length ? keys.map((k) => { const t = store.ttl(k); return `<tr><td>${esc(k)}</td><td>${esc(store.get(k))}</td><td>${t < 0 ? '' : t + 's'}</td></tr>`; }).join('') : '<tr><td colspan="3" style="color:var(--mut)">No keys yet</td></tr>';
  $('tx').textContent = store.tx ? 'transaction open' : 'no transaction'; $('tx').classList.toggle('on', !!store.tx);
}
function say(line) {
  const r = run(store, line);
  $('out').innerHTML += `<div><span class="c">› ${esc(line)}</span></div><div class="${r.startsWith('ERR') ? 'e' : 'o'}">${esc(r)}</div>`;
  $('out').scrollTop = 1e9; paint();
}
$('cmd').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && $('cmd').value.trim()) { hist.push($('cmd').value); hi = hist.length; say($('cmd').value); $('cmd').value = ''; }
  else if (e.key === 'ArrowUp' && hi > 0) $('cmd').value = hist[--hi];
});
$('theme').onclick = () => { const d = document.documentElement; d.dataset.theme = d.dataset.theme === 'dark' ? '' : 'dark'; };
['SET user:1 "Nour Said"', 'SET user:2 "Omar Fathy"', 'SET session:9f2 active EX 90', 'INCR page:views 41', 'INCR page:views', 'BEGIN', 'SET user:3 "Salma Reda"', 'DEL user:2', 'KEYS user:*', 'ROLLBACK', 'KEYS user:*'].forEach(say);
setInterval(paint, 1000); window.__ready = true;

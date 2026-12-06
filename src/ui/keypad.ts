// A door keypad: four digits, typed (number keys / numpad, Backspace, Enter, Esc) or clicked. Only a SHA-256 hash of
// the code (with a per-door salt) is ever stored; what's typed is hashed the same way and compared, so the code itself
// is in no file. Used by world/doors.ts for locked doors.
const CSS = `#keypad { position: fixed; inset: 0; display: none; align-items: center; justify-content: center; z-index: 60;
  background: rgba(0,0,0,.35); font-family: inherit; }
#keypad.on { display: flex; }
#keypad .pad { background: #111; color: #f2f2f2; border: 1px solid #2a2a2a; padding: 18px; width: 216px; }
#keypad .lbl { font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: #9a9a9a; }
#keypad .scr { height: 44px; margin: 8px 0 14px; display: flex; gap: 10px; align-items: center; font-size: 28px; letter-spacing: .3em; }
#keypad .scr.bad { color: #e5484d; }
#keypad .scr.ok { color: #3fb950; }
#keypad .keys { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
#keypad button { background: #1c1c1c; color: inherit; border: 1px solid #2c2c2c; height: 44px; font-size: 18px; font-family: inherit; cursor: pointer; }
#keypad button:hover { background: #262626; }
#keypad .hint { margin-top: 12px; font-size: 11px; color: #777; }`;

let el: HTMLDivElement | null = null, scr: HTMLDivElement, typed = '', current: { salt: string; hash: string; done: (ok: boolean) => void } | null = null;

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function check() {
  if (!current) return;
  const c = current, h = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(c.salt + typed)));
  const ok = h === c.hash;
  scr.className = 'scr ' + (ok ? 'ok' : 'bad');
  scr.textContent = ok ? 'ABERTA' : 'ERRADO';
  setTimeout(() => { if (ok) close(true); else { typed = ''; draw(); } }, ok ? 350 : 700);
}
function draw() { scr.className = 'scr'; scr.textContent = '•'.repeat(typed.length) + '_'.repeat(4 - typed.length); }
function press(k: string) {
  if (!current) return;
  if (k === 'C') { typed = typed.slice(0, -1); draw(); return; }
  if (k === 'OK') { if (typed.length === 4) void check(); return; }
  if (typed.length < 4) { typed += k; draw(); if (typed.length === 4) void check(); }
}
function close(ok: boolean) {
  if (!el || !current) return;
  const c = current; current = null; typed = '';
  el.classList.remove('on');
  c.done(ok);
}
function build() {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  el = document.createElement('div'); el.id = 'keypad';
  el.innerHTML = `<div class="pad"><div class="lbl">Código</div><div class="scr"></div><div class="keys">${
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map((k) => `<button data-k="${k}">${k === 'C' ? '⌫' : k}</button>`).join('')
  }</div><div class="hint">Esc para sair</div></div>`;
  document.body.appendChild(el);
  scr = el.querySelector('.scr') as HTMLDivElement;
  el.addEventListener('click', (e) => { const k = (e.target as HTMLElement).dataset?.k; if (k) press(k); else if (e.target === el) close(false); });
  // capture phase: while the pad is up, the keys type the code and never reach the game
  window.addEventListener('keydown', (e) => {
    if (!current) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (/^(Digit|Numpad)[0-9]$/.test(e.code)) press(e.code.slice(-1));
    else if (e.code === 'Backspace') press('C');
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') press('OK');
    else if (e.code === 'Escape') close(false);
  }, true);
  window.addEventListener('keyup', (e) => { if (current) { e.stopImmediatePropagation(); } }, true);
}

/** Shows the pad; `done(true)` once the typed code's hash matches. */
export function openKeypad(salt: string, hash: string, done: (ok: boolean) => void) {
  if (!el) build();
  if (current) return;
  current = { salt, hash, done }; typed = ''; draw();
  if (document.pointerLockElement) document.exitPointerLock();
  el!.classList.add('on');
}
export const keypadOpen = () => !!current;

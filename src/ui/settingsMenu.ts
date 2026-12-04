// The pause screen's DEFINIÇÕES page, laid out like a console game's settings (the friend's references, 4 Dec):
// the pages as chips along the top (Q / E or a click), each page's options as rows under headings (↑ ↓ or the mouse
// to pick, ← → / Enter to change, a click on a switch or an arrow, a drag along a bar; the Cheats buttons run on
// Enter or a click), a card on the right saying what the picked one does, R putting the page back to its defaults
// and ⌫ just the picked option. The list scrolls (the wheel, or following the selection) with its count and a thin
// bar beside it. Over the frozen game, blurred behind a violet tint (index.html #pause).
import { KEYS, SETTINGS, TABS, resetSettings, runAction, setSetting, setting, type KeyRow, type Setting, type Tab } from '../game/settings';

type Row = { el: HTMLDivElement; s?: Setting; k?: KeyRow };

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const chev = (d: string) => `<svg viewBox="0 0 10 16" aria-hidden="true"><path d="${d}"/></svg>`;
const LEFT = chev('M7 2 2 8l5 6'), RIGHT = chev('M3 2l5 6-5 6');
/** The mouse, with the button that does it lit (MOUSE: just moving it). */
function mouseSvg(b: string) {
  const lit = b === 'LMB' ? '<path d="M8 2.4v7H2.4V8.2A5.8 5.8 0 0 1 8 2.4z"/>' : b === 'RMB' ? '<path d="M8 2.4v7h5.6V8.2A5.8 5.8 0 0 0 8 2.4z"/>'
    : b === 'MMB' ? '<rect x="6.5" y="3.6" width="3" height="4.6" rx="1.5"/>' : '';
  return `<svg class="ms" viewBox="0 0 16 24" aria-hidden="true"><rect class="o" x="1.4" y="1.4" width="13.2" height="21.2" rx="6.6"/><path class="o" d="M8 1.4v8M1.4 9.4h13.2"/>${lit}</svg>`;
}
const keysHtml = (keys: string[]) => keys.map((k) => (k === '/' || k === '+' ? `<i>${k}</i>` : /^(LMB|RMB|MMB|MOUSE)$/.test(k) ? mouseSvg(k) : `<kbd>${esc(k)}</kbd>`)).join('');
const keysText = (keys: string[]) => keys.map((k) => ({ LMB: 'botão esquerdo', RMB: 'botão direito', MMB: 'roda do rato', MOUSE: 'rato' } as Record<string, string>)[k] ?? k).join(' ');
/** The page's own keys (Esc and M belong to the pause screen: main.ts). */
const CODES = ['KeyQ', 'KeyE', 'KeyR', 'Backspace', 'Delete', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Enter', 'NumpadEnter', 'Space', 'PageUp', 'PageDown', 'Home', 'End'];

export class SettingsMenu {
  readonly el: HTMLDivElement;
  private tab: Tab = 'som';
  private sel = 0;
  private rows: Row[] = [];
  private list: HTMLDivElement;
  private track: HTMLDivElement;
  private thumb: HTMLElement;
  private count: HTMLElement;
  private restartNote: HTMLElement;
  private startVals = new Map<string, number>();

  /** `back`: what Voltar does (the map page). */
  constructor(private parent: HTMLElement, private back: () => void) {
    this.el = document.createElement('div');
    this.el.id = 'settings';
    this.el.innerHTML = `
      <h3 class="st-title">Definições</h3>
      <div class="st-tabs"><kbd class="st-k">Q</kbd><div class="st-tabrow"></div><kbd class="st-k">E</kbd></div>
      <div class="st-list"></div>
      <div class="st-scroll"><i></i></div>
      <div class="st-foot"><span class="st-count"></span><span class="st-restart">* Aplica-se ao reiniciar o jogo</span></div>
      <div class="st-card"><h4></h4><div class="ln"></div><p class="d"></p><p class="v"></p><small></small></div>
      <div class="st-hints"><span data-k="r">Repor tudo<kbd>R</kbd></span><span data-k="d">Repor predefinição<kbd>⌫</kbd></span><span data-k="b">Voltar<kbd>Esc</kbd></span></div>`;
    parent.appendChild(this.el);
    const q = <T extends HTMLElement>(s: string) => this.el.querySelector<T>(s)!;
    this.list = q('.st-list'); this.track = q('.st-scroll'); this.thumb = q('.st-scroll i');
    this.count = q('.st-count'); this.restartNote = q('.st-restart');
    for (const s of SETTINGS) if (s.restart) this.startVals.set(s.id, setting(s.id));
    const row = q('.st-tabrow');
    for (const t of TABS) {
      const b = document.createElement('span'); b.innerHTML = `<i>${t.label}</i>`; b.dataset.tab = t.id;
      b.onclick = () => this.setTab(t.id);
      row.appendChild(b);
    }
    const [kq, ke] = this.el.querySelectorAll<HTMLElement>('.st-tabs .st-k');
    kq.onclick = () => this.key('KeyQ'); ke.onclick = () => this.key('KeyE');
    this.el.querySelectorAll<HTMLElement>('.st-hints span').forEach((h) => {
      h.onclick = () => { if (h.dataset.k === 'b') this.back(); else this.key(h.dataset.k === 'r' ? 'KeyR' : 'Backspace'); };
    });
    this.list.addEventListener('scroll', () => this.scrolled(), { passive: true });
    // straight from the keyboard while the page is up (held arrows repeat; nothing is lost between frames)
    addEventListener('keydown', (e) => {
      if (!this.visible || !CODES.includes(e.code)) return;
      e.preventDefault(); this.key(e.code);
    });
    addEventListener('resize', () => { if (this.visible) this.scrolled(); });
    this.setTab('som');
  }

  private get visible() { return this.parent.classList.contains('on') && this.parent.classList.contains('set'); }

  /** The page has just come up (hud.showPauseTab). */
  shown() { this.paint(); this.scrolled(); }

  setTab(t: Tab) {
    this.tab = t; this.sel = 0;
    this.el.querySelectorAll<HTMLElement>('.st-tabrow span').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
    this.el.classList.toggle('keys-page', t === 'teclas');
    this.build();
  }

  private build() {
    this.list.innerHTML = ''; this.rows = [];
    let group = '';
    const items: (Setting | KeyRow)[] = this.tab === 'teclas' ? KEYS : SETTINGS.filter((s) => s.tab === this.tab);
    for (const it of items) {
      if (it.group && it.group !== group) {
        group = it.group;
        const h = document.createElement('div'); h.className = 'st-head'; h.textContent = group;
        this.list.appendChild(h);
      }
      const el = document.createElement('div'); el.className = 'st-row';
      const i = this.rows.length;
      if ('keys' in it) {
        el.innerHTML = `<span>${esc(it.what)}</span><div class="st-keys">${keysHtml(it.keys)}</div>`;
        this.rows.push({ el, k: it });
      } else {
        const s = it;
        el.innerHTML = `<span>${esc(s.label)}${s.restart ? ' *' : ''}</span>` + (
          s.kind === 'toggle' ? '<em class="st-val"></em><b class="st-sw"></b>'
          : s.kind === 'choice' ? `<em class="st-val"></em><em class="st-idx"></em><i class="st-arr" data-d="-1">${LEFT}</i><i class="st-arr" data-d="1">${RIGHT}</i>`
          : s.kind === 'action' ? `<em class="st-val st-btn">${esc(s.btn ?? '')}</em><i class="st-arr" data-d="1">${RIGHT}</i>`
          : `<div class="st-bar"><div class="st-fill"></div>${s.live ? '' : '<div class="st-def"></div>'}</div><em class="st-num"></em>`);
        if (s.kind === 'range') {
          const bar = el.querySelector<HTMLElement>('.st-bar')!;
          const at = (e: MouseEvent) => {
            const b = bar.getBoundingClientRect();
            setSetting(s.id, s.min! + (s.max! - s.min!) * Math.min(1, Math.max(0, (e.clientX - b.left) / b.width))); this.paint();
          };
          bar.onmousedown = (e) => {
            e.preventDefault(); at(e);
            const mv = (ev: MouseEvent) => at(ev), up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); };
            addEventListener('mousemove', mv); addEventListener('mouseup', up);
          };
        } else {
          // a switch or a button: the whole row; a choice: its arrows, or the row for the next one
          el.onclick = (e) => { const d = (e.target as HTMLElement).closest<HTMLElement>('.st-arr')?.dataset.d; this.change(s, d ? Number(d) : 1); };
        }
        this.rows.push({ el, s });
      }
      // the mouse picks the row under it, but only when it really moves (scrolling the list under a still mouse
      // sends moves with no movement, which would snatch the keyboard's pick)
      el.addEventListener('mousemove', (e) => { if ((e.movementX || e.movementY) && this.sel !== i) { this.sel = i; this.paint(); } });
      this.list.appendChild(el);
    }
    this.list.scrollTop = 0;
    this.paint(); this.scrolled();
  }

  private card(title: string, desc: string, value: string, foot: string) {
    const c = this.el.querySelector('.st-card')!;
    c.querySelector('h4')!.textContent = title;
    c.querySelector('.d')!.textContent = desc;
    c.querySelector('.v')!.innerHTML = value;
    c.querySelector('small')!.textContent = foot;
  }

  private named(s: Setting, v: number) { return s.kind === 'toggle' ? (v ? 'Ligado' : 'Desligado') : s.kind === 'choice' ? s.opts![v] ?? '' : s.kind === 'action' ? s.btn ?? '' : s.fmt ? s.fmt(v) : String(v); }

  private paint() {
    this.rows.forEach((r, i) => {
      r.el.classList.toggle('sel', i === this.sel);
      const s = r.s; if (!s || s.kind === 'action') return;
      const v = setting(s.id);
      if (s.kind === 'toggle') { r.el.querySelector('.st-val')!.textContent = this.named(s, v); r.el.querySelector('.st-sw')!.classList.toggle('on', !!v); }
      else if (s.kind === 'choice') { r.el.querySelector('.st-val')!.textContent = this.named(s, v); r.el.querySelector('.st-idx')!.textContent = `${v + 1} / ${s.opts!.length}`; }
      else {
        const f = (v - s.min!) / (s.max! - s.min!), d = (s.def - s.min!) / (s.max! - s.min!);
        r.el.querySelector<HTMLElement>('.st-fill')!.style.width = `${f * 100}%`;
        const dm = r.el.querySelector<HTMLElement>('.st-def'); if (dm) dm.style.left = `${d * 100}%`;
        r.el.querySelector('.st-num')!.textContent = this.named(s, v);
      }
    });
    const r = this.rows[this.sel];
    if (r?.k) this.card(r.k.what, r.k.desc, '', keysText(r.k.keys));
    else if (r?.s?.kind === 'action') this.card(r.s.label, r.s.desc, '', 'Enter ou um clique para usar');
    else if (r?.s) {
      const s = r.s, v = setting(s.id), says = s.says?.[s.kind === 'toggle' ? (v ? 1 : 0) : v];
      this.card(s.label, s.desc, says ? `<b>${esc(this.named(s, v))}:</b> ${esc(says)}` : '',
        s.live ? 'O valor do jogo neste momento' : `Predefinição: ${this.named(s, s.def)}${s.restart ? ' · aplica-se ao reiniciar' : ''}`);
    }
    this.count.innerHTML = this.rows.length ? `<b>${this.sel + 1}</b> / ${this.rows.length}` : '';
    this.restartNote.classList.toggle('on', [...this.startVals].some(([id, v]) => setting(id) !== v));
  }

  private change(s: Setting, dir: number) {
    if (s.kind === 'action') { if (dir > 0) this.run(s); return; }
    if (s.kind === 'toggle') setSetting(s.id, setting(s.id) ? 0 : 1);
    else if (s.kind === 'choice') setSetting(s.id, setting(s.id) + dir);
    else setSetting(s.id, setting(s.id) + dir * s.step!);
    this.paint();
  }

  /** A Cheats button: do it, and say so on the row for a moment. */
  private run(s: Setting) {
    runAction(s.id);
    const el = this.rows.find((r) => r.s === s)?.el, val = el?.querySelector('.st-val');
    if (!el || !val) return;
    el.classList.add('done'); val.textContent = 'Feito';
    clearTimeout(Number(el.dataset.t));
    el.dataset.t = String(setTimeout(() => { el.classList.remove('done'); val.textContent = s.btn ?? ''; }, 900));
  }

  /** Pick row `i` (round the ends when `wrap`) and bring it into view. */
  private pick(i: number, wrap = false) {
    const n = this.rows.length; if (!n) return;
    this.sel = wrap ? (i + n) % n : Math.min(n - 1, Math.max(0, i));
    this.paint(); this.reveal();
  }

  /** Scroll so the picked row (and its heading, if it's the first under one) sits clear of the faded edges. */
  private reveal() {
    const L = this.list, r = this.rows[this.sel]?.el; if (!r) return;
    const head = r.previousElementSibling?.classList.contains('st-head') ? (r.previousElementSibling as HTMLElement) : null;
    const pad = Math.min(L.clientHeight * 0.22, r.offsetHeight * 1.5);
    const top = this.sel === 0 ? 0 : (head ?? r).offsetTop - pad, bottom = r.offsetTop + r.offsetHeight + pad;
    let to = L.scrollTop;
    if (top < to) to = top; else if (bottom > to + L.clientHeight) to = bottom - L.clientHeight;
    to = Math.max(0, Math.min(L.scrollHeight - L.clientHeight, to));
    if (Math.abs(to - L.scrollTop) > 1) L.scrollTo({ top: to, behavior: 'smooth' });
  }

  /** The faded edges and the scroll bar, after a scroll or a new page. */
  private scrolled() {
    const L = this.list, max = L.scrollHeight - L.clientHeight;
    L.classList.toggle('fade-t', L.scrollTop > 2);
    L.classList.toggle('fade-b', L.scrollTop < max - 2);
    this.track.classList.toggle('on', max > 2);
    if (max > 2) { this.thumb.style.height = `${(L.clientHeight / L.scrollHeight) * 100}%`; this.thumb.style.top = `${(L.scrollTop / L.scrollHeight) * 100}%`; }
  }

  /** A key on the page. */
  key(code: string) {
    const t = TABS.findIndex((x) => x.id === this.tab), row = this.rows[this.sel];
    switch (code) {
      case 'KeyQ': this.setTab(TABS[(t + TABS.length - 1) % TABS.length].id); break;
      case 'KeyE': this.setTab(TABS[(t + 1) % TABS.length].id); break;
      case 'KeyR': if (this.tab !== 'teclas') { resetSettings(this.tab); this.paint(); } break;
      case 'Backspace': case 'Delete': if (row?.s) { resetSettings(this.tab, row.s.id); this.paint(); } break;
      case 'ArrowUp': case 'KeyW': this.pick(this.sel - 1, true); break;
      case 'ArrowDown': case 'KeyS': this.pick(this.sel + 1, true); break;
      case 'PageUp': this.pick(this.sel - 6); break;
      case 'PageDown': this.pick(this.sel + 6); break;
      case 'Home': this.pick(0); break;
      case 'End': this.pick(this.rows.length - 1); break;
      case 'ArrowLeft': case 'KeyA': if (row?.s) this.change(row.s, -1); break;
      default: if (row?.s) this.change(row.s, 1);   // → D Enter Space
    }
  }
}

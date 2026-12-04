// The pause screen's DEFINIÇÕES tab: categories along the top (Q / E or click), the options as rows (↑ ↓ to pick,
// ← → or drag to change, click a switch), a card on the right explaining the picked one, R restores the defaults.
import { KEYS, SETTINGS, TABS, resetSettings, runAction, setSetting, setting, type Setting, type Tab } from '../game/settings';

export class SettingsMenu {
  readonly el: HTMLDivElement;
  private tab: Tab = 'som';
  private sel = 0;
  private rows: HTMLDivElement[] = [];
  private list: Setting[] = [];
  private restartNote: HTMLDivElement;
  private startVals = new Map<string, number>();

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.id = 'settings';
    this.el.innerHTML = `
      <div class="st-head"><small>Vila Real de Santo António</small><h3>Definições</h3></div>
      <div class="st-tabs"><kbd>Q</kbd><div class="st-tabrow"></div><kbd>E</kbd></div>
      <div class="st-list"></div>
      <div class="st-card"><small></small><h4></h4><p></p><div class="st-foot"></div></div>
      <div class="st-restart">Reinicia o jogo para aplicar as alterações marcadas com *</div>`;
    parent.appendChild(this.el);
    this.restartNote = this.el.querySelector('.st-restart')!;
    for (const s of SETTINGS) if (s.restart) this.startVals.set(s.id, setting(s.id));
    const row = this.el.querySelector('.st-tabrow')!;
    for (const t of TABS) {
      const b = document.createElement('span'); b.textContent = t.label; b.dataset.tab = t.id;
      b.onclick = () => this.setTab(t.id);
      row.appendChild(b);
    }
    this.setTab('som');
    // straight from the keyboard while the page is up (held arrows repeat; nothing is lost between frames)
    addEventListener('keydown', (e) => {
      if (!parent.classList.contains('on') || !parent.classList.contains('set')) return;
      if (['KeyQ', 'KeyE', 'KeyR', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Enter'].includes(e.code)) { e.preventDefault(); this.key(e.code); }
    });
  }

  setTab(t: Tab) {
    this.tab = t; this.sel = 0;
    this.el.querySelectorAll<HTMLElement>('.st-tabrow span').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
    this.build();
  }

  private build() {
    const box = this.el.querySelector('.st-list')!;
    box.innerHTML = ''; this.rows = [];
    if (this.tab === 'teclas') {
      this.list = [];
      for (const [k, what] of KEYS) {
        const r = document.createElement('div'); r.className = 'st-row st-key';
        r.innerHTML = `<span>${what}</span><kbd>${k}</kbd>`;
        box.appendChild(r);
      }
      this.card('Teclas', 'Teclado e rato', 'As teclas do jogo. A pé e ao volante usam-se as mesmas.', '');
      return;
    }
    this.list = SETTINGS.filter((s) => s.tab === this.tab);
    this.list.forEach((s, i) => {
      const r = document.createElement('div'); r.className = 'st-row';
      r.innerHTML = s.kind === 'action'
        ? `<span>${s.label}</span><div class="st-btn">${s.btn ?? 'OK'}</div>`
        : s.kind === 'toggle'
        ? `<span>${s.label}${s.restart ? ' *' : ''}</span><div class="st-sw"><b>DESLIGADO</b><b>LIGADO</b></div>`
        : `<span>${s.label}${s.restart ? ' *' : ''}</span><i class="st-arr">‹</i><div class="st-bar"><div class="st-fill"></div><div class="st-knob"></div><div class="st-def"${s.live ? ' hidden' : ''}></div></div><i class="st-arr">›</i><em></em>`;
      r.onmouseenter = () => { this.sel = i; this.paint(); };
      if (s.kind === 'toggle' || s.kind === 'action') r.onclick = () => this.change(s, 1);
      else {
        const arr = r.querySelectorAll<HTMLElement>('.st-arr');
        arr[0].onclick = () => this.change(s, -1); arr[1].onclick = () => this.change(s, 1);
        const bar = r.querySelector<HTMLElement>('.st-bar')!;
        const at = (e: MouseEvent) => { const b = bar.getBoundingClientRect(); setSetting(s.id, s.min! + (s.max! - s.min!) * Math.min(1, Math.max(0, (e.clientX - b.left) / b.width))); this.paint(); };
        bar.onmousedown = (e) => {
          at(e);
          const mv = (ev: MouseEvent) => at(ev), up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); };
          addEventListener('mousemove', mv); addEventListener('mouseup', up);
        };
      }
      box.appendChild(r); this.rows.push(r);
    });
    this.paint();
  }

  private card(kind: string, title: string, desc: string, foot: string) {
    const c = this.el.querySelector('.st-card')!;
    c.querySelector('small')!.textContent = kind; c.querySelector('h4')!.textContent = title;
    c.querySelector('p')!.textContent = desc; c.querySelector('.st-foot')!.textContent = foot;
  }

  private paint() {
    this.list.forEach((s, i) => {
      const r = this.rows[i], v = setting(s.id);
      r.classList.toggle('sel', i === this.sel);
      if (s.kind === 'action') return;
      if (s.kind === 'toggle') { const b = r.querySelectorAll('b'); b[0].classList.toggle('on', !v); b[1].classList.toggle('on', !!v); }
      else {
        const f = (v - s.min!) / (s.max! - s.min!), d = (s.def - s.min!) / (s.max! - s.min!);
        r.querySelector<HTMLElement>('.st-fill')!.style.width = `${f * 100}%`;
        r.querySelector<HTMLElement>('.st-knob')!.style.left = `${f * 100}%`;
        r.querySelector<HTMLElement>('.st-def')!.style.left = `${d * 100}%`;
        r.querySelector('em')!.textContent = s.fmt ? s.fmt(v) : String(v);
      }
    });
    const s = this.list[this.sel];
    if (s) {
      const def = s.kind === 'toggle' ? (s.def ? 'ligado' : 'desligado') : s.fmt ? s.fmt(s.def) : String(s.def);
      const foot = s.kind === 'action' ? 'Enter ou clique' : s.live ? 'Aplica-se logo' : `${s.restart ? 'Aplica-se ao reiniciar' : 'Aplica-se logo'} · predefinição ${def}`;
      this.card(TABS.find((t) => t.id === s.tab)!.label, s.label, s.desc, foot);
    }
    this.restartNote.classList.toggle('on', [...this.startVals].some(([id, v]) => setting(id) !== v));
  }

  private change(s: Setting, dir: number) {
    if (s.kind === 'action') {
      if (dir < 0) return;
      runAction(s.id);
      // a moment of FEITO on the button (the console one closes this screen anyway)
      const btn = this.rows[this.list.indexOf(s)]?.querySelector<HTMLElement>('.st-btn');
      if (btn) { btn.textContent = 'FEITO'; setTimeout(() => { btn.textContent = s.btn ?? 'OK'; }, 1200); }
      return;
    }
    if (s.kind === 'toggle') setSetting(s.id, setting(s.id) ? 0 : 1);
    else setSetting(s.id, setting(s.id) + dir * s.step!);
    this.paint();
  }

  /** Keyboard while the tab is open (codes pressed this frame). */
  key(code: string) {
    const i = TABS.findIndex((t) => t.id === this.tab);
    if (code === 'KeyQ') this.setTab(TABS[(i + TABS.length - 1) % TABS.length].id);
    else if (code === 'KeyE') this.setTab(TABS[(i + 1) % TABS.length].id);
    else if (code === 'KeyR') { resetSettings(this.tab === 'teclas' ? undefined : this.tab); this.paint(); }
    else if (!this.list.length) return;
    else if (code === 'ArrowUp' || code === 'KeyW') { this.sel = (this.sel + this.list.length - 1) % this.list.length; this.paint(); }
    else if (code === 'ArrowDown' || code === 'KeyS') { this.sel = (this.sel + 1) % this.list.length; this.paint(); }
    else if (code === 'ArrowLeft' || code === 'KeyA') this.change(this.list[this.sel], -1);
    else if (code === 'ArrowRight' || code === 'KeyD' || code === 'Enter') this.change(this.list[this.sel], 1);
  }
}

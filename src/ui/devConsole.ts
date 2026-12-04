// The command console: \ opens a line at the bottom left (the key left of 1 on a Portuguese keyboard, the one over
// Enter on a US one; also Definições › Admin › Consola). Type a command and Enter runs it (↑ / ↓ go through the last
// ones, Esc or the same key closes it). `ajuda` lists them. The game keeps running but reads no keys or mouse while
// it's open (main.ts).
export interface Command {
  /** The word typed (pt-PT), and other words that do the same. */
  name: string; alias?: string[];
  /** Shown in `ajuda`, e.g. "limpo | chuva | auto". */
  args?: string; help: string;
  /** Returns what to show. */
  run(args: string[]): string;
}

const CSS = `
.devc { position: fixed; left: 24px; bottom: 250px; width: min(560px, 60vw); z-index: 60; font-family: var(--font, system-ui, sans-serif);
  display: none; flex-direction: column; gap: 6px; pointer-events: auto; }
.devc.on { display: flex; }
.devc-log { display: flex; flex-direction: column; gap: 2px; max-height: 40vh; overflow: hidden; justify-content: flex-end; }
.devc-log div { color: #f4efe2; font-size: 14px; line-height: 1.35; text-shadow: 0 1px 2px #000, 0 0 6px rgba(0,0,0,.6); white-space: pre-wrap; }
.devc-log div.me { color: #b9c3cf; }
.devc-log div.err { color: #ff9b8a; }
.devc-in { display: flex; align-items: center; gap: 8px; background: rgba(12,13,15,.78); border-radius: 3px; padding: 8px 12px;
  box-shadow: 0 6px 24px rgba(0,0,0,.45); }
.devc-in span { color: #e7c86e; font-weight: 700; font-size: 15px; }
.devc-in input { flex: 1; background: transparent; border: 0; outline: 0; color: #fff; font: inherit; font-size: 15px; }
`;

export class DevConsole {
  open = false;
  private root: HTMLDivElement;
  private log: HTMLDivElement;
  private field: HTMLInputElement;
  private hist: string[] = [];
  private hi = 0;

  constructor(private cmds: Command[]) {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.root = document.createElement('div'); this.root.className = 'devc';
    this.log = document.createElement('div'); this.log.className = 'devc-log';
    const bar = document.createElement('div'); bar.className = 'devc-in';
    const p = document.createElement('span'); p.textContent = '>';
    this.field = document.createElement('input'); this.field.spellcheck = false; this.field.autocomplete = 'off';
    this.field.placeholder = 'comando (ajuda para a lista)';
    bar.append(p, this.field); this.root.append(this.log, bar); document.body.appendChild(this.root);
    // the keys typed here stay here (the game's input listens on window)
    this.field.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.code === 'Backquote' || e.code === 'Backslash' || e.code === 'IntlBackslash' || e.code === 'Escape') { e.preventDefault(); this.close(); }
      else if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); this.submit(); }
      else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
        e.preventDefault();
        if (!this.hist.length) return;
        this.hi = Math.max(0, Math.min(this.hist.length, this.hi + (e.code === 'ArrowUp' ? -1 : 1)));
        this.field.value = this.hist[this.hi] ?? '';
      }
    });
    this.field.addEventListener('keyup', (e) => e.stopPropagation());
  }

  toggle() { if (this.open) this.close(); else this.show(); }

  show() {
    this.open = true; this.root.classList.add('on'); this.field.value = ''; this.hi = this.hist.length;
    setTimeout(() => this.field.focus(), 0);   // (after the key that opened it, so it isn't typed in)
  }

  close() { this.open = false; this.root.classList.remove('on'); this.field.blur(); this.log.replaceChildren(); }

  /** Run a line as if typed (tests). */
  exec(line: string): string {
    const [w, ...args] = line.trim().split(/\s+/);
    if (!w) return '';
    const word = w.toLowerCase().replace(/^\//, '');
    const c = this.cmds.find((k) => k.name === word || k.alias?.includes(word));
    if (!c) throw new Error(`Comando desconhecido: ${w} (escreve ajuda)`);
    return c.run(args.map((a) => a.toLowerCase()));
  }

  /** The list for `ajuda`. */
  help(): string { return this.cmds.map((c) => `${c.name}${c.args ? ' ' + c.args : ''}  —  ${c.help}`).join('\n'); }

  private submit() {
    const line = this.field.value.trim();
    this.field.value = '';
    if (!line) { this.close(); return; }
    if (this.hist[this.hist.length - 1] !== line) this.hist.push(line);
    this.hi = this.hist.length;
    this.print(line, 'me');
    try { const out = this.exec(line); if (out) this.print(out); } catch (e) { this.print((e as Error).message, 'err'); }
    while (this.log.children.length > 30) this.log.firstChild!.remove();
  }

  private print(text: string, cls = '') {
    const d = document.createElement('div'); d.textContent = text; if (cls) d.className = cls; this.log.appendChild(d);
  }
}

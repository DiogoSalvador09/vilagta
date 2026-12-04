// "[E] Abrir porta" / "[E] Fechar porta" by a door the player can open (world/doors.ts). Same look as the stand's prompt.
const CSS = `#door-prompt { left: 50%; bottom: 168px; transform: translateX(-50%); font-size: 18px; opacity: 0; transition: opacity .2s ease; }
#door-prompt.on { opacity: 1; }`;

export class DoorPrompt {
  private readonly el: HTMLDivElement;
  private last: string | null = null;
  constructor() {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    this.el = document.createElement('div');
    this.el.id = 'door-prompt';
    this.el.className = 'hud';
    document.body.appendChild(this.el);
  }
  show(text: string | null) {
    if (text === this.last) return;
    this.last = text;
    if (text) this.el.innerHTML = `<kbd>E</kbd>${text}`;
    this.el.classList.toggle('on', !!text);
  }
}

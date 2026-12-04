// Burger Ranch's counter screens (pt-PT): the "[E] Fazer pedido" prompt and the menu: section tabs across the top,
// the items of the section (picture, name, price), the player's money and a line for messages.
import type { MenuSection } from '../game/burgerRanch/menu';

const CSS = `
#food-prompt { left: 50%; bottom: 168px; transform: translateX(-50%); font-size: 18px; opacity: 0; transition: opacity .2s ease; }
#food-prompt.on { opacity: 1; }
#food-menu { position: fixed; left: 48px; top: 50%; transform: translateY(-50%); width: 520px; z-index: 30; display: none;
  background: #17181a; color: #f4efe2; font-family: var(--font); box-shadow: 0 18px 50px rgba(0,0,0,.5); border-radius: 4px; overflow: hidden; }
#food-menu.on { display: block; }
#food-menu header { padding: 18px 24px 12px; border-bottom: 4px solid #f2b01e; display: flex; align-items: baseline; gap: 14px; }
#food-menu header h2 { margin: 0; font-size: 28px; font-weight: 900; letter-spacing: .04em; color: #f2b01e; }
#food-menu header span { font-size: 12px; letter-spacing: .2em; text-transform: uppercase; opacity: .65; }
#food-menu nav { display: flex; flex-wrap: wrap; gap: 4px; padding: 10px 16px 6px; }
#food-menu nav b { padding: 5px 10px; font-size: 14px; border-radius: 3px; background: #2a2c2f; opacity: .75; }
#food-menu nav b.sel { background: #f2b01e; color: #17181a; opacity: 1; }
#food-menu ol { list-style: none; margin: 0; padding: 6px 0; max-height: 52vh; overflow: hidden; }
#food-menu li { display: flex; align-items: center; gap: 12px; padding: 4px 22px; font-size: 18px; }
#food-menu li img { width: 52px; height: 52px; flex: none; }
#food-menu li b { margin-left: auto; font-weight: 700; }
#food-menu li.sel { background: #c8102e; }
#food-menu li.dear b { opacity: .5; }
#food-menu footer { padding: 10px 24px 16px; border-top: 1px solid rgba(244,239,226,.15); font-size: 14px; }
#food-menu footer .fm-money { font-size: 17px; font-weight: 700; }
#food-menu footer .fm-msg { min-height: 20px; margin-top: 6px; font-weight: 700; color: #7ee09c; }
#food-menu footer .fm-msg.bad { color: #ff6b5e; }
#food-menu footer .fm-keys { margin-top: 6px; opacity: .7; }
`;

const eur = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const eur2 = (v: number) => eur.format(v);

export class FoodMenu {
  private readonly promptEl: HTMLDivElement;
  private readonly menu: HTMLDivElement;
  private readonly tabs: HTMLElement;
  private readonly rows: HTMLOListElement;
  private readonly money: HTMLDivElement;
  private readonly msg: HTMLDivElement;
  private shown = false;
  private last = '';

  constructor(private readonly thumbs: () => string[][]) {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    this.promptEl = document.createElement('div');
    this.promptEl.id = 'food-prompt';
    this.promptEl.className = 'hud';
    this.promptEl.innerHTML = '<kbd>E</kbd>Fazer pedido';
    document.body.appendChild(this.promptEl);
    this.menu = document.createElement('div');
    this.menu.id = 'food-menu';
    this.menu.innerHTML = `<header><h2>BURGER RANCH</h2><span>Desde 1993 · Vila Real de Santo António</span></header><nav></nav><ol></ol>
<footer><div class="fm-money"></div><div class="fm-msg"></div>
<div class="fm-keys"><kbd>←</kbd><kbd>→</kbd>secção · <kbd>↑</kbd><kbd>↓</kbd>escolher · <kbd>Enter</kbd>comprar · <kbd>Esc</kbd>sair</div></footer>`;
    document.body.appendChild(this.menu);
    this.tabs = this.menu.querySelector('nav')!;
    this.rows = this.menu.querySelector('ol')!;
    this.money = this.menu.querySelector('.fm-money')!;
    this.msg = this.menu.querySelector('.fm-msg')!;
  }

  prompt(on: boolean) {
    if (on === this.shown) return;
    this.shown = on;
    this.promptEl.classList.toggle('on', on);
  }

  open(menu: MenuSection[], sec: number, sel: number, money: number) { this.menu.classList.add('on'); this.list(menu, sec, sel, money); }
  close() { this.menu.classList.remove('on'); }

  list(menu: MenuSection[], sec: number, sel: number, money: number) {
    const key = `${sec}:${sel}:${money}`;
    if (key === this.last) return;
    this.last = key;
    this.tabs.innerHTML = menu.map((s, i) => `<b class="${i === sec ? 'sel' : ''}">${s.name}</b>`).join('');
    const th = this.thumbs()[sec] ?? [];
    this.rows.innerHTML = menu[sec].items.map((it, i) =>
      `<li class="${i === sel ? 'sel' : ''}${it.price > money ? ' dear' : ''}">${th[i] ? `<img src="${th[i]}" alt="">` : '<img alt="">'}${it.name}<b>${eur.format(it.price)}</b></li>`).join('');
    this.money.textContent = `Dinheiro: ${eur.format(money)}`;
  }

  message(text: string, bad = false) {
    this.msg.textContent = text;
    this.msg.classList.toggle('bad', bad);
  }
}

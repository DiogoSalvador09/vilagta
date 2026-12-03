// SULDRIVE's screens (pt-PT): the "[E] Ver carros" prompt at its door and the list of cars for sale.
// Built here (no markup in index.html): a cream panel with the stand's navy logo, rows of name, paint and price, the
// player's money, and a line for "Dinheiro insuficiente".
import type { StockCar } from '../game/dealership/catalogue';

const CSS = `
#dealer-prompt { left: 50%; bottom: 168px; transform: translateX(-50%); font-size: 18px; opacity: 0; transition: opacity .2s ease; }
#dealer-prompt.on { opacity: 1; }
#dealer-menu { position: fixed; left: 48px; top: 50%; transform: translateY(-50%); width: 430px; z-index: 30; display: none;
  background: #f2ebdb; color: #1b2244; font-family: var(--font); box-shadow: 0 18px 50px rgba(0,0,0,.45); border-radius: 3px; overflow: hidden; }
#dealer-menu.on { display: block; }
#dealer-menu header { padding: 22px 26px 16px; border-bottom: 3px solid #1b2244; }
#dealer-menu header img { display: block; width: 250px; }
#dealer-menu header span { display: block; margin-top: 8px; font-size: 12px; letter-spacing: .22em; text-transform: uppercase; opacity: .7; }
#dealer-menu ol { list-style: none; margin: 0; padding: 8px 0; }
#dealer-menu li { display: flex; align-items: center; gap: 12px; padding: 9px 26px; font-size: 18px; }
#dealer-menu li i { width: 16px; height: 16px; border-radius: 50%; border: 1px solid rgba(27,34,68,.35); flex: none; }
#dealer-menu li b { margin-left: auto; font-weight: 700; }
#dealer-menu li.sel { background: #1b2244; color: #f2ebdb; }
#dealer-menu li.sel i { border-color: rgba(242,235,219,.6); }
#dealer-menu li.dear b { opacity: .55; }
#dealer-menu footer { padding: 12px 26px 18px; border-top: 1px solid rgba(27,34,68,.2); font-size: 14px; }
#dealer-menu footer .dm-money { font-size: 17px; font-weight: 700; }
#dealer-menu footer .dm-msg { min-height: 20px; margin-top: 6px; font-weight: 700; }
#dealer-menu footer .dm-msg.bad { color: #a3262b; }
#dealer-menu footer .dm-keys { margin-top: 6px; opacity: .7; }
#dealer-menu kbd { border-color: rgba(27,34,68,.45); }
`;

const eur = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

export class DealerMenu {
  private readonly promptEl: HTMLDivElement;
  private readonly menu: HTMLDivElement;
  private readonly rows: HTMLOListElement;
  private readonly money: HTMLDivElement;
  private readonly msg: HTMLDivElement;
  private shown = false;
  private lastRows = '';

  constructor() {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    this.promptEl = document.createElement('div');
    this.promptEl.id = 'dealer-prompt';
    this.promptEl.className = 'hud';
    this.promptEl.innerHTML = '<kbd>E</kbd>Ver carros';
    document.body.appendChild(this.promptEl);

    this.menu = document.createElement('div');
    this.menu.id = 'dealer-menu';
    this.menu.innerHTML = `<header><img alt="SULDRIVE" src="${import.meta.env.BASE_URL}assets/suldrive/logo.png"><span>Stand automóvel · Vila Real de Santo António</span></header>
<ol></ol><footer><div class="dm-money"></div><div class="dm-msg"></div>
<div class="dm-keys"><kbd>↑</kbd><kbd>↓</kbd>escolher · <kbd>Enter</kbd>comprar · <kbd>Esc</kbd>sair</div></footer>`;
    document.body.appendChild(this.menu);
    this.rows = this.menu.querySelector('ol')!;
    this.money = this.menu.querySelector('.dm-money')!;
    this.msg = this.menu.querySelector('.dm-msg')!;
  }

  prompt(on: boolean) {
    if (on === this.shown) return;
    this.shown = on;
    this.promptEl.classList.toggle('on', on);
  }

  open(stock: StockCar[], sel: number, money: number) {
    this.menu.classList.add('on');
    this.list(stock, sel, money);
  }

  close() { this.menu.classList.remove('on'); }

  list(stock: StockCar[], sel: number, money: number) {
    const html = stock.map((c, i) =>
      `<li class="${i === sel ? 'sel' : ''}${c.price > money ? ' dear' : ''}"><i style="background:${c.colour}"></i>${c.name}<b>${eur.format(c.price)}</b></li>`).join('');
    if (html !== this.lastRows) this.rows.innerHTML = this.lastRows = html;
    const m = `Dinheiro: ${eur.format(money)}`;
    if (this.money.textContent !== m) this.money.textContent = m;
  }

  message(text: string, bad = false) {
    this.msg.textContent = text;
    this.msg.classList.toggle('bad', bad);
  }
}

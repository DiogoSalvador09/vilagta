// Keyboard + mouse state. Edge-triggered presses are consumed with `pressed()`.
import { onSetting, setting } from '../game/settings';
export class Input {
  private down = new Set<string>();
  private hits = new Set<string>();
  private sens = 1;
  private invY = 1;
  /** the look speed while aiming (right button held), on top of `sens` */
  private aimK = 1;
  mouseDX = 0;
  mouseDY = 0;
  wheel = 0;
  /** Left button pressed this frame. */
  mouseDown = false;
  /** Right button held (aim). */
  aiming = false;
  /** Left button held (a charged kick / a timed shot). */
  fireHeld = false;

  constructor(target: HTMLElement) {
    addEventListener('keydown', (e) => {
      if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow') || e.code.startsWith('Alt')) e.preventDefault();
      // Ctrl is crouch: Ctrl + a game key must not reach the browser (Ctrl+R reloads the page, Ctrl+D bookmarks...)
      if (e.ctrlKey && !e.shiftKey && !e.altKey) e.preventDefault();
      if (!this.down.has(e.code)) this.hits.add(e.code);
      this.down.add(e.code);
    });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => { this.down.clear(); this.fireHeld = false; this.aiming = false; });
    // the look speed (aiming has its own), and the vertical flip from the settings
    const look = () => { this.sens = setting('sens'); this.aimK = setting('sensAim') / 100; this.invY = setting('invertY') ? -1 : 1; };
    look(); onSetting(look);
    addEventListener('mousemove', (e) => { const k = this.sens * (this.aiming ? this.aimK : 1); this.mouseDX += e.movementX * k; this.mouseDY += e.movementY * k * this.invY; });
    addEventListener('mousedown', (e) => { if (e.button === 0 && document.pointerLockElement) { this.mouseDown = true; this.fireHeld = true; } if (e.button === 2) this.aiming = true; });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.fireHeld = false; if (e.button === 2) this.aiming = false; });
    addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('wheel', (e) => { this.wheel += Math.sign(e.deltaY); }, { passive: true });
    addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });   // crouched + wheel: no page zoom
    // Ctrl+W can't be stopped by a page: while playing (mouse captured) closing the tab asks first
    addEventListener('beforeunload', (e) => { if (document.pointerLockElement) { e.preventDefault(); e.returnValue = ''; } });
    // No pointer lock under automation: headless Chromium on Windows clips the REAL cursor
    // to its 1280x720 viewport while the lock is held, trapping the user's mouse.
    // Raw mouse (unadjustedMovement): the OS's pointer acceleration / smoothing off, so a camera turn follows the hand
    // evenly (with it on, the deltas arrive bunched and the view stutters as you move the mouse: Diogo 4 Dec 'choppy
    // when I move my mouse'). Browsers without it reject the option: then the plain lock.
    target.addEventListener('click', () => {
      target.focus(); if (navigator.webdriver) return;
      const el = target as HTMLElement & { requestPointerLock(o?: { unadjustedMovement?: boolean }): Promise<void> | void };
      try { const r = el.requestPointerLock({ unadjustedMovement: true }); if (r && typeof (r as Promise<void>).catch === 'function') (r as Promise<void>).catch(() => el.requestPointerLock()); }
      catch { el.requestPointerLock(); }
    });
  }

  held(...codes: string[]): boolean { return codes.some((c) => this.down.has(c)); }
  pressed(code: string): boolean { if (this.hits.has(code)) { this.hits.delete(code); return true; } return false; }
  axis(neg: string[], pos: string[]): number { return (this.held(...pos) ? 1 : 0) - (this.held(...neg) ? 1 : 0); }
  /** Vehicle steering in right-handed Y-up (+1 = left / A, -1 = right / D). */
  steer(): number { return this.axis(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']); }

  /** Nothing held or pressed (the travel flight from the map plays on its own). */
  suspend() { this.down.clear(); this.hits.clear(); this.mouseDX = 0; this.mouseDY = 0; this.wheel = 0; this.mouseDown = false; this.fireHeld = false; this.aiming = false; }

  /** Call once per frame after reading. */
  endFrame() { this.hits.clear(); this.mouseDX = 0; this.mouseDY = 0; this.wheel = 0; this.mouseDown = false; }
}

// Keyboard + mouse state. Edge-triggered presses are consumed with `pressed()`.
export class Input {
  private down = new Set<string>();
  private hits = new Set<string>();
  mouseDX = 0;
  mouseDY = 0;
  wheel = 0;
  /** Left button pressed this frame. */
  mouseDown = false;
  /** Right button held (aim). */
  aiming = false;

  constructor(target: HTMLElement) {
    addEventListener('keydown', (e) => {
      if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow') || e.code.startsWith('Alt')) e.preventDefault();
      if (!this.down.has(e.code)) this.hits.add(e.code);
      this.down.add(e.code);
    });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => this.down.clear());
    addEventListener('mousemove', (e) => { this.mouseDX += e.movementX; this.mouseDY += e.movementY; });
    addEventListener('mousedown', (e) => { if (e.button === 0 && document.pointerLockElement) this.mouseDown = true; if (e.button === 2) this.aiming = true; });
    addEventListener('mouseup', (e) => { if (e.button === 2) this.aiming = false; });
    addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('wheel', (e) => { this.wheel += Math.sign(e.deltaY); }, { passive: true });
    // No pointer lock under automation: headless Chromium on Windows clips the REAL cursor
    // to its 1280x720 viewport while the lock is held, trapping the user's mouse.
    target.addEventListener('click', () => { target.focus(); if (!navigator.webdriver) target.requestPointerLock?.(); });
  }

  held(...codes: string[]): boolean { return codes.some((c) => this.down.has(c)); }
  pressed(code: string): boolean { if (this.hits.has(code)) { this.hits.delete(code); return true; } return false; }
  axis(neg: string[], pos: string[]): number { return (this.held(...pos) ? 1 : 0) - (this.held(...neg) ? 1 : 0); }

  /** Call once per frame after reading. */
  endFrame() { this.hits.clear(); this.mouseDX = 0; this.mouseDY = 0; this.wheel = 0; this.mouseDown = false; }
}

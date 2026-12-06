// Keys, the on-screen d-pad, and the two ways the d-pad can map onto an isometric grid.
//
// On screen the grid's four directions are the four diagonals. Each d-pad press has to pick one:
//   mode A: Left = down-left,  Down = down-right, Right = up-right,  Up = up-left
//   mode B: Left = up-left,    Up = up-right,     Right = down-right, Down = down-left
// (tile deltas: down-left is +z, down-right +x, up-right -z, up-left -x)
export const DPAD = {
  A: { left: [0, 1], down: [1, 0], right: [0, -1], up: [-1, 0] },
  B: { left: [-1, 0], up: [0, -1], right: [1, 0], down: [0, 1] },
};
export const DPAD_HINT = { A: 'Left goes down-left', B: 'Left goes up-left' };

// The letters go by where the key sits (e.code), not what it prints, so WASD and E are under the same fingers on any
// layout. A walks: on a keyboard the act key is E (or Enter), never A.
const KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down',
};
const dirOf = (e) => KEYS[e.code] || KEYS[e.key];

// Which buttons to name on screen: the touch pad's (A act, B jump) or the keyboard's (E, Space). It follows the last
// thing used, so a laptop with a touch screen names whichever the player is pressing. <html class="touchy"> shows the
// pad's names; anything that names a key writes both (keyName) and the style sheet shows one.
const TOUCH = !!(matchMedia?.('(pointer: coarse)').matches && navigator.maxTouchPoints > 0);
const touchy = (on) => document.documentElement.classList.toggle('touchy', on);
touchy(TOUCH);
export const keyName = (pad, kb) => `<span class="k-pad">${pad}</span><span class="k-kb">${kb}</span>`;
export const ACT_KEY = keyName('A', 'E'), JUMP_KEY = keyName('B', 'Space');

export class Input {
  constructor() {
    this.held = [];          // directions held, most recent last
    this.handlers = {};
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      touchy(false);
      const d = dirOf(e);
      if (d) { this.press(d); e.preventDefault(); return; }
      if (e.repeat) return;
      const c = e.code;
      if (e.key === ' ') { this.emit('jump'); e.preventDefault(); }
      else if (e.key === 'Enter' || c === 'KeyE' || c === 'NumpadEnter') this.emit('act');
      else if (e.key === 'Escape' || e.key === 'Backspace') this.emit('back');
      else if (c === 'KeyP') this.emit('auto');
      else if (c === 'KeyF') this.emit('speed');
      else if (c === 'KeyC') this.emit('call');
      else if (e.key === 'Tab') { this.emit('menu'); e.preventDefault(); }
    });
    window.addEventListener('keyup', (e) => { const d = dirOf(e); if (d) this.release(d); });
    window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') touchy(true); }, true);
    window.addEventListener('blur', () => { this.held.length = 0; });
  }
  on(name, fn) { (this.handlers[name] ||= []).push(fn); }
  emit(name, arg) { for (const fn of this.handlers[name] || []) fn(arg); }
  press(d) { if (!this.held.includes(d)) { this.held.push(d); this.emit('dir', d); } }
  release(d) { const i = this.held.indexOf(d); if (i >= 0) this.held.splice(i, 1); }
  dir() { return this.held[this.held.length - 1] || null; }

  // Wire up touch/mouse buttons: data-dir="left" etc., data-btn="jump" | "act" | "back".
  bindPad(root) {
    for (const b of root.querySelectorAll('[data-dir]')) {
      const d = b.dataset.dir;
      const down = (e) => { e.preventDefault(); this.press(d); b.classList.add('on'); };
      const up = (e) => { e.preventDefault(); this.release(d); b.classList.remove('on'); };
      b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up);
      b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
    }
    for (const b of root.querySelectorAll('[data-btn]')) {
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.emit(b.dataset.btn); });
    }
  }
}

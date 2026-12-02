// Keyboard + mouse + touch input, read as one frame's intent.
// The player moves with arrows/WASD or by holding the mouse/touch; Space or click fires a
// focus burst. The game reads `pressed` edges (start, restart, pause, mute) once per frame.
const KEY_LEFT = ['ArrowLeft', 'a', 'A'];
const KEY_RIGHT = ['ArrowRight', 'd', 'D'];
const KEY_UP = ['ArrowUp', 'w', 'W'];
const KEY_DOWN = ['ArrowDown', 's', 'S'];

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.pointerX = null;
    this.pointerY = null;
    this.pointerDown = false;
    this.canvas = canvas;
    window.addEventListener('keydown', (event) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.key);
      this.keys.add(event.key);
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.key));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pointerDown = false;
    });
    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.pointerX = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.pointerY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    });
    canvas.addEventListener('pointerdown', (event) => {
      this.pointerDown = true;
      this.pressed.add('pointer');
      const rect = canvas.getBoundingClientRect();
      this.pointerX = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.pointerY = ((event.clientY - rect.top) / rect.height) * canvas.height;
      event.preventDefault();
    });
    window.addEventListener('pointerup', () => {
      this.pointerDown = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  /** The frame's movement direction, -1..1 on each axis, from keys or pointer drag. */
  moveVector(playerX, playerY) {
    let x = 0;
    let y = 0;
    if (KEY_LEFT.some((k) => this.keys.has(k))) x -= 1;
    if (KEY_RIGHT.some((k) => this.keys.has(k))) x += 1;
    if (KEY_UP.some((k) => this.keys.has(k))) y -= 1;
    if (KEY_DOWN.some((k) => this.keys.has(k))) y += 1;
    if (this.pointerDown && this.pointerX !== null && this.pointerY !== null) {
      const dx = this.pointerX - playerX;
      const dy = this.pointerY - playerY;
      const dist = Math.hypot(dx, dy);
      if (dist > 12) {
        x = dx / dist;
        y = dy / dist;
      }
    }
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  firing() {
    return this.keys.has(' ') || this.pointerDown;
  }

  /** True once for a key pressed since the last frame (also clears it). */
  wasPressed(key) {
    const hit = this.pressed.has(key);
    if (hit) this.pressed.delete(key);
    return hit;
  }

  endFrame() {
    this.pressed.clear();
  }
}

// TIDE CLAW — input. One file, one job: keyboard + pointer state.
// The world never reads the DOM; it reads this object. The screenshot
// autopilot writes into the same object, so staged frames use real input.

export function createInput() {
  return {
    pointerX: 640,
    pointerY: 360,
    pointerDown: false,
    clicked: false, // consumed by the world each tick
    keys: new Set(),
    // Direct setters the autopilot and the browser listeners both use.
    press(key) {
      this.keys.add(key);
    },
    release(key) {
      this.keys.delete(key);
    },
    move(x, y) {
      this.pointerX = x;
      this.pointerY = y;
    },
    click(x, y) {
      this.pointerX = x;
      this.pointerY = y;
      this.pointerDown = true;
      this.clicked = true;
    },
    endClick() {
      this.pointerDown = false;
    },
    isDown(key) {
      return this.keys.has(key);
    },
    consumeClick() {
      const c = this.clicked;
      this.clicked = false;
      return c;
    },
  };
}

// Wire real browser events into an input object. Returns a detach function.
export function attachInput(input, canvas) {
  const onKeyDown = (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      e.preventDefault();
    }
    input.press(k);
  };
  const onKeyUp = (e) => input.release(e.key.toLowerCase());
  const rectOf = () => canvas.getBoundingClientRect();
  const toGame = (e) => {
    const r = rectOf();
    return {
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 720,
    };
  };
  const onMove = (e) => {
    const p = toGame(e);
    input.move(p.x, p.y);
  };
  const onDown = (e) => {
    const p = toGame(e);
    input.click(p.x, p.y);
  };
  const onUp = () => input.endClick();
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
  };
}

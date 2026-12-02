// VERDANT VALE — keyboard and mouse input.
// One job: track which keys are held and deliver clicks to the game loop
// as a queue, so a click is never read twice and never lost between frames.

export function createInput(canvas) {
  const keys = new Set();
  const clicks = [];
  let mouseX = 0;
  let mouseY = 0;
  let mouseDown = false;

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    keys.add(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = canvasPos(event);
    mouseX = p.x;
    mouseY = p.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = canvasPos(event);
    mouseX = p.x;
    mouseY = p.y;
    mouseDown = true;
    clicks.push({ x: p.x, y: p.y });
  });
  window.addEventListener('pointerup', () => { mouseDown = false; });

  return {
    // Held-key test: accepts 'w', 'ArrowUp', ' ' and friends.
    held(key) { return keys.has(key); },
    // True only on the frame the key went down (edge trigger).
    pressed(key) {
      if (!keys.has(key)) return false;
      keys.delete(key);
      return true;
    },
    // Drain the click queue (each click delivered exactly once).
    drainClicks() {
      return clicks.splice(0, clicks.length);
    },
    mouse() { return { x: mouseX, y: mouseY, down: mouseDown }; },
  };
}

// Pointer and keyboard input: position in field coordinates, held keys, and
// pointer-down state for firing; main.js turns them into steer + fire.

export function attachInput(canvas, field, handlers) {
  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (field.w / rect.width),
      y: (event.clientY - rect.top) * (field.h / rect.height),
    };
  }
  canvas.addEventListener('pointermove', (e) => handlers.onMove(toField(e)));
  canvas.addEventListener('pointerdown', (e) => handlers.onDown(toField(e)));
  window.addEventListener('pointerup', () => handlers.onUp());
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    handlers.onKey(e.key, true);
  });
  window.addEventListener('keyup', (e) => handlers.onKey(e.key, false));
}

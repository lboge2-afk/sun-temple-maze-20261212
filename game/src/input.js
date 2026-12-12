// First-person input: WASD movement, arrow turning, mouse-drag looking.

export function createInput(canvas, actions) {
  const input = { forward: 0, strafe: 0, turn: 0, sprint: false };
  const held = new Set();
  let dragging = false;
  let dragMoved = 0;
  let lastX = 0;
  let downX = 0;
  let downY = 0;

  function refresh() {
    input.forward = (held.has('w') || held.has('arrowup') ? 1 : 0) - (held.has('s') || held.has('arrowdown') ? 1 : 0);
    input.strafe = (held.has('d') ? 1 : 0) - (held.has('a') ? 1 : 0);
    input.turn = (held.has('arrowright') || held.has('e') ? 1 : 0) - (held.has('arrowleft') || held.has('q') ? 1 : 0);
    input.sprint = held.has('shift');
  }

  window.addEventListener('keydown', (event) => {
    const name = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(name)) event.preventDefault();
    if (event.repeat) return;
    held.add(name);
    refresh();
    if (name === 'enter' || name === ' ') actions.confirm();
    if (name === 'p' || name === 'escape') actions.pause();
    if (name === 'r') actions.restart();
    if (name === 'm') actions.mute();
    if (name >= '1' && name <= '5') actions.choose(Number(name) - 1);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.key.toLowerCase());
    refresh();
  });
  window.addEventListener('blur', () => {
    held.clear();
    refresh();
  });

  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    dragMoved = 0;
    lastX = event.clientX;
    downX = event.clientX;
    downY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
    actions.wakeAudio();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    lastX = event.clientX;
    dragMoved += Math.abs(dx);
    actions.look(dx * 0.0042);
  });
  canvas.addEventListener('pointerup', (event) => {
    dragging = false;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * 1280;
    const y = (event.clientY - rect.top) / rect.height * 800;
    if (dragMoved < 6 && Math.hypot(event.clientX - downX, event.clientY - downY) < 8) {
      actions.click(x, y);
    }
  });

  return input;
}

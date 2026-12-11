// Keyboard and mouse, kept deliberately thin: held keys for the flippers and plunger,
// one-shot actions for the shop, and local pointer coordinates for the HUD rows.

const ONE_SHOT = {
  Space: 'launch',
  Enter: 'launch',
  KeyN: 'nudge',
  KeyA: 'pawn',
  KeyS: 'sell',
  KeyH: 'hammer',
  KeyG: 'close',
  KeyR: 'restart',
  Digit1: 'select0',
  Digit2: 'select1',
  Digit3: 'select2',
  Digit4: 'select3',
  Digit5: 'select4',
  Digit6: 'select5',
  Numpad1: 'select0',
  Numpad2: 'select1',
  Numpad3: 'select2',
  Numpad4: 'select3',
  Numpad5: 'select4',
  Numpad6: 'select5',
};

const BLOCK = new Set([
  'Space',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Slash',
  'KeyA',
  'KeyS',
  'KeyH',
  'KeyG',
  'KeyN',
  'KeyZ',
]);

export function createInput(canvas) {
  const held = new Set();
  const actions = [];
  const pointer = { x: 0, y: 0, inTable: false, inside: false };
  let mouseFlipper = null;

  const localPoint = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  window.addEventListener('keydown', (event) => {
    if (BLOCK.has(event.code)) event.preventDefault();
    if (event.repeat) {
      held.add(event.code);
      return;
    }
    held.add(event.code);
    const action = ONE_SHOT[event.code];
    if (action) actions.push(action);
  });

  window.addEventListener('keyup', (event) => {
    if (BLOCK.has(event.code)) event.preventDefault();
    held.delete(event.code);
  });

  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('mousemove', (event) => {
    const p = localPoint(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
    pointer.inTable = p.x < 856;
    if (mouseFlipper === 'left' && !pointer.inTable) mouseFlipper = null;
  });

  canvas.addEventListener('mouseleave', () => {
    pointer.inside = false;
    pointer.inTable = false;
    mouseFlipper = null;
  });

  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    const p = localPoint(event);
    pointer.x = p.x;
    pointer.y = p.y;
    if (p.x >= 856) {
      actions.push('hud-click');
      return;
    }
    mouseFlipper = p.x < 434 ? 'left' : 'right';
  });

  window.addEventListener('mouseup', () => {
    mouseFlipper = null;
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    pointer,
    leftHeld: () => held.has('KeyZ') || held.has('ArrowLeft') || held.has('KeyM') || mouseFlipper === 'left',
    rightHeld: () => held.has('Slash') || held.has('ArrowRight') || mouseFlipper === 'right',
    launchHeld: () => held.has('Space') || held.has('Enter'),
    take: () => actions.splice(0, actions.length),
  };
}

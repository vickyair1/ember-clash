// Ember Clash — keyboard input. One clear job: turn raw keys into per-player
// intents (move, jump, block, jab, kick, sweep, special) with edge detection.

const down = new Set();
const pressed = new Set(); // codes pressed since the last frame was consumed

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', sweep: 'KeyV', uppercut: 'KeyT', special: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: ['Comma', 'Numpad1'], kick: ['Period', 'Numpad2'],
  sweep: ['Slash', 'Numpad3'], uppercut: ['ShiftRight', 'Numpad0'], special: ['Quote', 'NumpadEnter'],
};

function anyDown(codes) {
  const list = Array.isArray(codes) ? codes : [codes];
  return list.some((c) => down.has(c));
}

function anyPressed(codes) {
  const list = Array.isArray(codes) ? codes : [codes];
  return list.some((c) => pressed.has(c));
}

// Read one player's intent for this frame. `facing` is 1 (faces right) or -1.
// Holding back (away from the opponent) also blocks, fighting-game style.
export function readPlayer(map, facing) {
  const back = facing === 1 ? map.left : map.right;
  const fwd = facing === 1 ? map.right : map.left;
  return {
    left: anyDown(map.left),
    right: anyDown(map.right),
    forward: anyDown(fwd),
    back: anyDown(back),
    jump: anyPressed(map.jump),
    block: anyDown(map.block) || anyDown(back),
    crouch: anyDown(map.block),
    jab: anyPressed(map.jab),
    kick: anyPressed(map.kick),
    sweep: anyPressed(map.sweep),
    uppercut: anyPressed(map.uppercut),
    special: anyPressed(map.special),
  };
}

export function consumePressed() {
  pressed.clear();
}

export function installKeyboard(onUiKey) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    down.add(e.code);
    if (onUiKey) onUiKey(e.code, e);
  });
  window.addEventListener('keyup', (e) => down.delete(e.code));
  window.addEventListener('blur', () => { down.clear(); pressed.clear(); });
}

// Mouse: used on the title screen (click to start, click CPU toggle).
export function installMouse(onClick) {
  window.addEventListener('mousedown', (e) => { if (onClick) onClick(e.clientX, e.clientY); });
}

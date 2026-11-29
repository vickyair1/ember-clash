// Keyboard and mouse input. Held keys steer; presses of attack and jump keys
// are queued as one-frame edges and taken once by the loop, so a press between
// two frames is never lost and never counted twice. A key released while the
// tab is hidden never sends keyup, so blur lets go of everything.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_CPU = 8;
export const ACTION_REMATCH = 16;

const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  down: 'KeyS',
  jab: 'KeyF',
  kick: 'KeyG',
  sweep: 'KeyV',
  uppercut: 'KeyT',
  special: 'KeyH',
};

const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  down: 'ArrowDown',
  jab: 'Comma',
  kick: 'Period',
  sweep: 'Slash',
  uppercut: 'ShiftRight',
  special: 'Quote',
};

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);
const CPU = new Set(['KeyC']);
const REMATCH = new Set(['KeyR']);

/** A snapshot for one fighter: held movement, pressed-this-frame actions. */
export function emptySnapshot() {
  return {
    left: false, right: false, jump: false, down: false,
    jab: false, kick: false, sweep: false, uppercut: false, special: false,
  };
}

function readSnapshot(held, pressed, keys) {
  return {
    left: held.has(keys.left),
    right: held.has(keys.right),
    jump: pressed.has(keys.jump),
    down: held.has(keys.down),
    jab: pressed.has(keys.jab),
    kick: pressed.has(keys.kick),
    sweep: pressed.has(keys.sweep),
    uppercut: pressed.has(keys.uppercut),
    special: pressed.has(keys.special),
  };
}

export function createInput(target) {
  const held = new Set();
  let pressed = new Set();
  let actions = 0;
  let anyKey = false;

  window.addEventListener('keydown', (event) => {
    anyKey = true;
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (CPU.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CPU;
    } else if (REMATCH.has(event.code)) {
      if (!event.repeat) actions |= ACTION_REMATCH;
    }
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
    if (CONFIRM.has(event.code) || P1_KEYS.left === event.code || P2_KEYS.left === event.code
      || P1_KEYS.right === event.code || P2_KEYS.right === event.code) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
    pressed.clear();
  });
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
    anyKey = true;
  });

  return {
    /** Snapshots for both players, from this frame's keys. */
    snapshots() {
      return [readSnapshot(held, pressed, P1_KEYS), readSnapshot(held, pressed, P2_KEYS)];
    },
    /** The one-shot menu actions since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** True when any key or click happened since the last call. */
    takeAnyKey() {
      const taken = anyKey;
      anyKey = false;
      return taken;
    },
    /** Clear the pressed-this-frame edges; call once per simulation step. */
    endStep() {
      pressed = new Set();
    },
  };
}

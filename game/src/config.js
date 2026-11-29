// Ember Clash — every tuning number, colour and move definition in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const FIELD = { width: 1280, height: 720, groundY: 600 };

export const ROUND_TIME_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 25;

/** Gravity applied to airborne fighters, in px per frame squared. */
export const GRAVITY = 0.85;

/** Frames a fighter lies down after a sweep before getting back up. */
export const KNOCKDOWN_FRAMES = 48;

/** Frames of invulnerability while getting up from a knockdown. */
export const WAKEUP_INVULN_FRAMES = 12;

/** How long, in frames, a pressed attack waits for an opening before it is dropped. */
export const INPUT_BUFFER_FRAMES = 7;

/** How many projectiles may exist at once. */
export const PROJECTILE_POOL = 8;

/** How many particles may exist at once. */
export const PARTICLE_POOL = 240;

export const PALETTE = {
  backdrop: '#17101f',
  skyTop: '#2b1055',
  skyMid: '#7b2d5e',
  skyLow: '#ff7e3d',
  sunCore: '#ffd76a',
  sunGlow: '#ff9a3d',
  farRoof: '#3a1f4d',
  nearRoof: '#241430',
  floor: '#4a2c1e',
  floorLine: '#6b4226',
  lantern: '#ffcf5e',
  lanternGlow: '#ff9a3d',
  text: '#fff3e0',
  muted: '#cbb3a6',
  hudBack: '#1d1226',
  hudFrame: '#ffcf5e',
  timerBack: '#241430',
  kiraBar: '#ff5a2a',
  kiraBarDark: '#a11d12',
  bramBar: '#4fa8ff',
  bramBarDark: '#1d4f8a',
  meter: '#ffd23f',
  meterBack: '#3a2a12',
  chip: '#b8b8c8',
  spark: '#ffe066',
  blockSpark: '#8fd0ff',
  fire: '#ff8c1a',
  ko: '#ff2e2e',
};

/** The five moves every fighter has, with their own numbers per fighter. */
function moveTable(damageScale, reachScale) {
  return {
    jab: {
      name: 'Jab',
      startup: 4, active: 3, recovery: 8,
      range: Math.round(78 * reachScale), height: 46,
      damage: Math.round(5 * damageScale),
      knockback: 3, hitstop: 3, hitstun: 11, blockstun: 8,
      launch: 0, knockdown: false, kind: 'jab',
    },
    kick: {
      name: 'Kick',
      startup: 8, active: 4, recovery: 14,
      range: Math.round(108 * reachScale), height: 52,
      damage: Math.round(8 * damageScale),
      knockback: 5, hitstop: 5, hitstun: 15, blockstun: 12,
      launch: 0, knockdown: false, kind: 'kick',
    },
    sweep: {
      name: 'Sweep',
      startup: 10, active: 4, recovery: 20,
      range: Math.round(96 * reachScale), height: 30,
      damage: Math.round(10 * damageScale),
      knockback: 4, hitstop: 6, hitstun: 0, blockstun: 12,
      launch: 0, knockdown: true, kind: 'sweep', low: true,
    },
    uppercut: {
      name: 'Uppercut',
      startup: 7, active: 5, recovery: 18,
      range: Math.round(76 * reachScale), height: 110,
      damage: Math.round(12 * damageScale),
      knockback: 6, hitstop: 7, hitstun: 0, blockstun: 12,
      launch: 14, knockdown: false, kind: 'uppercut',
    },
    special: {
      name: 'Ember Shot',
      startup: 12, active: 2, recovery: 16,
      range: 0, height: 0,
      damage: Math.round(10 * damageScale),
      knockback: 4, hitstop: 4, hitstun: 13, blockstun: 10,
      launch: 0, knockdown: false, kind: 'special',
    },
  };
}

export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'The Ember Blade',
    width: 56,
    height: 150,
    crouchHeight: 104,
    walkSpeed: 5.4,
    jumpVel: 16.5,
    health: MAX_HEALTH,
    colours: {
      skin: '#f2c49b',
      gi: '#e23b2e',
      giDark: '#8f1d12',
      trim: '#ffb347',
      hair: '#2b1a12',
      band: '#ffcf3f',
      boots: '#5a1f16',
    },
    moves: moveTable(1, 1),
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'The Stone Fist',
    width: 86,
    height: 168,
    crouchHeight: 116,
    walkSpeed: 3.7,
    jumpVel: 15.2,
    health: MAX_HEALTH,
    colours: {
      skin: '#c9a184',
      gi: '#3f6ea8',
      giDark: '#1d3a5c',
      trim: '#9fb6c9',
      hair: '#20242c',
      band: '#d8dee6',
      boots: '#2c313a',
    },
    moves: moveTable(1.4, 1.12),
  },
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

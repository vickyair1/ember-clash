// Ember Clash — shared constants, fighter definitions and move data.
// One clear job: every number the combat, the stage and the HUD agree on.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 596;
export const GRAVITY = 0.85;
export const WALK_SPEED = 4.4;
export const JUMP_V = -15.5;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const STAGE_LEFT = 70;
export const STAGE_RIGHT = VIEW_W - 70;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 25;

// Moves: startup/active/recovery in frames at 60fps, reach in px from the
// fighter's centre, damage, knockback, hitstun and meter gained on landing.
export const MOVES = {
  jab:       { startup: 4,  active: 3,  recovery: 8,  reach: 78,  damage: 4, knockback: 2.5, hitstun: 12, blockstun: 7,  meter: 6,  hitstop: 3 },
  kick:      { startup: 8,  active: 4,  recovery: 14, reach: 112, damage: 7, knockback: 5,   hitstun: 17, blockstun: 10, meter: 9,  hitstop: 4 },
  sweep:     { startup: 11, active: 4,  recovery: 19, reach: 100, damage: 6, knockback: 7,   hitstun: 24, blockstun: 10, meter: 9,  hitstop: 4, knockdown: true },
  uppercut:  { startup: 9,  active: 5,  recovery: 21, reach: 84,  damage: 9, knockback: 6,   hitstun: 22, blockstun: 11, meter: 11, hitstop: 5, launch: true },
  fireball:  { startup: 14, active: 1,  recovery: 20, reach: 60,  damage: 8, knockback: 4,   hitstun: 16, blockstun: 10, meter: 0,  hitstop: 3, projectile: true },
};

export const BLOCK_CHIP = 1;      // damage that leaks through a block
export const METER_ON_TAKE_HIT = 4;
export const METER_ON_BLOCK = 3;

// Original fighters. Kira is the fast ember blade; Bram is the heavy stone fist.
export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Blade',
    colors: { gi: '#d92626', giDark: '#8f1414', trim: '#ffb347', skin: '#f2c89b', hair: '#2b1a12', accent: '#ff6a00', pants: '#3a2a22' },
    speed: 1.12,
    damageMul: 0.95,
    specialName: 'Ember Wave',
    specialColor: '#ff7a1a',
    blurb: 'A travelling sword-dancer. Quick jabs, a long kick, and a wave of living ember.',
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'the Stone Fist',
    colors: { gi: '#2f6fd0', giDark: '#173f7d', trim: '#9fd8ff', skin: '#c98d5f', hair: '#101418', accent: '#59c2ff', pants: '#232c3a' },
    speed: 0.92,
    damageMul: 1.12,
    specialName: 'Stone Surge',
    specialColor: '#4db2ff',
    blurb: 'A retired quarry champion. Slow, heavy, and every hit lands like a falling rock.',
  },
};

export const STAGE = {
  name: 'Sunset Rooftop Dojo',
  skyTop: '#2b1a4d',
  skyMid: '#c94b6d',
  skyLow: '#ff9a3d',
  sun: '#ffd97a',
  roof: '#4a2c2a',
  roofEdge: '#6b3a34',
  tile: '#5d3630',
};

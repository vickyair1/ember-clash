// The staged screenshots behind ?shot=cover|clash|special|ko. Each scene sets
// the real match objects to a fixed, deterministic state — the fighters' real
// poses, the real HUD, real particles and a real banner — and the renderer
// paints it, so every shot is what the game itself draws in a browser.

import { FIELD, MAX_HEALTH } from './config.js';
import {
  PHASE_FIGHT, PHASE_ROUND_END, startMatch, startRound,
} from './match.js';
import {
  STATE_ATTACK, STATE_BLOCKSTUN, STATE_HITSTUN, STATE_KO, STATE_WIN,
} from './fighter.js';
import {
  spawnBlockSpark, spawnDamageNumber, spawnHitSpark,
} from './particles.js';
import { spawnFireball } from './projectiles.js';
import { SCREEN_FIGHT } from './render.js';

/** Put both fighters on their marks in a fighting stance. */
function placeFighters(match, p1x, p2x) {
  const [p1, p2] = match.fighters;
  p1.x = p1x;
  p2.x = p2x;
  p1.y = FIELD.groundY;
  p2.y = FIELD.groundY;
  p1.facing = 1;
  p2.facing = -1;
  p1.state = 'idle';
  p2.state = 'idle';
  p1.vx = 0;
  p2.vx = 0;
  p1.vy = 0;
  p2.vy = 0;
}

/** The cover: KIRA's kick landing on BRAM, spark and damage number flying. */
function stageCover(match) {
  startMatch(match, false);
  match.phase = PHASE_FIGHT;
  match.timerFrames = 47 * 60;
  match.banner = null;
  const [p1, p2] = match.fighters;
  p1.roundsWon = 1;
  p1.health = 82;
  p2.health = 62;
  p1.meter = 55;
  p2.meter = 30;
  placeFighters(match, 560, 640);
  p1.state = STATE_ATTACK;
  p1.move = p1.def.moves.kick;
  p1.moveT = p1.move.startup + 1;
  p2.state = STATE_HITSTUN;
  p2.stateT = 10;
  const hitX = 640;
  const hitY = FIELD.groundY - 110;
  spawnHitSpark(match.particles, hitX, hitY, '#ffe066');
  spawnDamageNumber(match.particles, hitX, hitY - 34, '8', '#ffe066');
}

/** A clash: KIRA's jab against BRAM's block, blue block spark. */
function stageClash(match) {
  startMatch(match, false);
  match.phase = PHASE_FIGHT;
  match.timerFrames = 38 * 60;
  match.banner = null;
  const [p1, p2] = match.fighters;
  p1.health = 94;
  p2.health = 88;
  p1.meter = 20;
  p2.meter = 64;
  placeFighters(match, 540, 636);
  p1.state = STATE_ATTACK;
  p1.move = p1.def.moves.jab;
  p1.moveT = p1.move.startup + 1;
  p2.state = STATE_BLOCKSTUN;
  p2.stateT = 8;
  p2.blocking = true;
  const hitX = 636;
  const hitY = FIELD.groundY - 120;
  spawnBlockSpark(match.particles, hitX, hitY, '#8fd0ff');
  spawnDamageNumber(match.particles, hitX, hitY - 34, '1', '#b8b8c8');
}

/** A special: KIRA's fireball in flight while BRAM holds his guard. */
function stageSpecial(match) {
  startMatch(match, false);
  match.phase = PHASE_FIGHT;
  match.timerFrames = 52 * 60;
  match.banner = null;
  const [p1, p2] = match.fighters;
  p1.health = 90;
  p2.health = 75;
  p1.meter = 40;
  p2.meter = 70;
  placeFighters(match, 430, 830);
  p1.state = STATE_ATTACK;
  p1.move = p1.def.moves.special;
  p1.moveT = p1.move.startup + 1;
  p2.blocking = true;
  spawnFireball(match.projectiles, p1, 640, FIELD.groundY - 96, 1, p1.def.moves.special.damage, '#ff8c1a');
}

/** The K.O.: the banner, BRAM down, KIRA in a victory pose. */
function stageKo(match) {
  startMatch(match, false);
  startRound(match);
  match.phase = PHASE_ROUND_END;
  match.phaseT = 120;
  match.timerFrames = 12 * 60;
  const [p1, p2] = match.fighters;
  p1.roundsWon = 1;
  p1.health = MAX_HEALTH;
  p2.health = 0;
  p1.meter = 78;
  p2.meter = 12;
  placeFighters(match, 560, 700);
  p1.state = STATE_WIN;
  p2.state = STATE_KO;
  match.banner = { text: 'K.O.!', sub: 'KIRA takes round 1', t: 120, maxT: 150 };
  spawnHitSpark(match.particles, 700, FIELD.groundY - 60, '#ffe066');
  spawnDamageNumber(match.particles, 700, FIELD.groundY - 120, '12', '#ffe066');
}

/**
 * Set `match` to the named scene (cover, clash, special or ko; any other name
 * is the cover) and return the screen to draw over it.
 */
export function stageShot(name, match) {
  if (name === 'clash') stageClash(match);
  else if (name === 'special') stageSpecial(match);
  else if (name === 'ko') stageKo(match);
  else stageCover(match);
  return { screen: SCREEN_FIGHT };
}

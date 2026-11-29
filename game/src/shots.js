// Ember Clash — screenshot staging. One clear job: given ?shot=<name>, put
// the match into one deterministic, readable moment and freeze it there, so
// the screenshots are real renders of the game's own code in a set pose.
//
// Shots:
//   cover   — Kira's kick landing on Bram, hit spark, fireball already spent
//   clash   — close-range exchange, Bram's jab against Kira's block
//   special — Kira's Ember Wave in flight, Bram blocking, meters showing
//   ko      — K.O.! Bram down, Kira in her victory pose, match won
//
// Each shot also sets window.__shotReady once staged, for the shot driver.

import { GROUND_Y } from './config.js';

function freezeFighter(f, opts) {
  f.poseHold = opts.pose || null;
  if (opts.state) f.state = opts.state;
  if (opts.move) { f.move = opts.move; f.moveFrame = opts.moveFrame ?? 20; }
  if (opts.health !== undefined) f.health = opts.health;
  if (opts.meter !== undefined) f.meter = opts.meter;
  if (opts.x !== undefined) f.x = opts.x;
  if (opts.facing !== undefined) f.facing = opts.facing;
  if (opts.y !== undefined) f.y = opts.y;
  f.vx = 0; f.vy = 0;
  f.stateFrame = opts.stateFrame ?? 4;
}

export function applyShot(match, name) {
  match.phase = 'shot';
  match.cpuOn = false;
  match.banner = null;
  match.particles.list = [];
  match.particles.frozen = true; // the staged sparks stay lit for the shot
  match.projectiles = [];
  const a = match.p1, b = match.p2;

  if (name === 'cover') {
    match.round = 2;
    match.timeLeft = 47;
    a.roundsWon = 1; b.roundsWon = 0;
    freezeFighter(a, { pose: 'kick', state: 'attack', move: 'kick', moveFrame: 10, health: 72, meter: 40, x: 560, facing: 1 });
    freezeFighter(b, { state: 'hit', health: 58, meter: 65, x: 700, facing: -1, stateFrame: 3 });
    match.particles.spark(676, GROUND_Y - 120, '#ffd23e', 18, 8);
    match.particles.damageNumber(676, GROUND_Y - 160, '-7');
    match.particles.addShake(4);
  } else if (name === 'clash') {
    match.round = 1;
    match.timeLeft = 53;
    freezeFighter(a, { pose: 'block', state: 'block', health: 88, meter: 22, x: 590, facing: 1 });
    freezeFighter(b, { pose: 'jab', state: 'attack', move: 'jab', moveFrame: 5, health: 91, meter: 18, x: 690, facing: -1 });
    match.particles.spark(640, GROUND_Y - 118, '#9fd8ff', 10, 5);
    match.particles.ring(640, GROUND_Y - 118, '#9fd8ff');
  } else if (name === 'special') {
    match.round = 2;
    match.timeLeft = 31;
    a.roundsWon = 0; b.roundsWon = 1;
    freezeFighter(a, { pose: 'fireball', state: 'attack', move: 'fireball', moveFrame: 15, health: 64, meter: 12, x: 430, facing: 1 });
    freezeFighter(b, { pose: 'block', state: 'block', health: 77, meter: 84, x: 880, facing: -1 });
    match.spawnProjectile(a);
    const proj = match.projectiles[0];
    proj.x = 545;
    match.particles.spark(545, GROUND_Y - 118, '#ff7a1a', 10, 5);
    match.particles.ring(545, GROUND_Y - 118, '#ff9a3d');
  } else if (name === 'ko') {
    match.round = 3;
    match.timeLeft = 12;
    a.roundsWon = 1; b.roundsWon = 1;
    freezeFighter(a, { pose: 'win', state: 'win', health: 41, meter: 58, x: 560, facing: 1 });
    freezeFighter(b, { pose: 'ko', state: 'ko', health: 0, meter: 30, x: 780, facing: -1 });
    match.phase = 'matchEnd';
    match.winner = a;
    match.banner = { big: 'K.O.!', sub: 'KIRA WINS THE MATCH', until: Infinity };
    match.particles.spark(780, GROUND_Y - 90, '#ff5a3c', 20, 8);
    match.particles.ring(780, GROUND_Y - 80, '#ffd23e');
  } else {
    // Unknown shot: a plain mid-fight frame.
    match.round = 1;
    match.timeLeft = 55;
    freezeFighter(a, { state: 'idle', health: 100, meter: 10, x: 480, facing: 1 });
    freezeFighter(b, { state: 'idle', health: 100, meter: 10, x: 800, facing: -1 });
  }
  // In shot mode the match update loop only animates particles; the freeze
  // above holds the fighters, so the frame stays exactly as staged.
  match.phase = name === 'ko' ? 'matchEnd' : 'shot';
  window.__shotReady = true;
}

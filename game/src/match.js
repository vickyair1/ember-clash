// Match flow: rounds, the 60-second timer, banners, hit resolution, hitstop,
// knockback, meter, and the win. One match is best of 3 rounds; a round ends
// by K.O. or by time up, and the match ends when a fighter takes two rounds.

import {
  FIELD, FIGHTERS, KNOCKDOWN_FRAMES, MAX_HEALTH, MAX_METER,
  ROUNDS_TO_WIN, ROUND_TIME_SECONDS,
} from './config.js';
import {
  STATE_ATTACK, STATE_BLOCKSTUN, STATE_HITSTUN, STATE_KNOCKDOWN,
  STATE_KO, STATE_LAUNCHED, STATE_WIN,
  createFighter, fighterAttackBox, fighterBodyBox, resetFighter,
  updateFighter,
} from './fighter.js';
import {
  createParticles, spawnBlockSpark, spawnClashBurst, spawnDamageNumber, spawnDust,
  spawnEmber, spawnHitSpark, updateParticles,
} from './particles.js';
import {
  createProjectiles, drawProjectiles, spawnFireball, updateProjectiles,
} from './projectiles.js';
import { createCpu, decideCpuInput } from './cpu.js';

export const PHASE_TITLE = 'title';
export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

const INTRO_FRAMES = 78;
const FIGHT_BANNER_FRAMES = 34;
const ROUND_END_FRAMES = 150;
const SPAWN_P1_X = 400;
const SPAWN_P2_X = 824;

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x
    && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createMatch(audio) {
  return {
    audio,
    phase: PHASE_TITLE,
    fighters: [createFighter(FIGHTERS.kira, 0), createFighter(FIGHTERS.bram, 1)],
    projectiles: createProjectiles(),
    particles: createParticles(),
    cpu: createCpu(),
    cpuEnabled: false,
    roundNum: 1,
    timerFrames: ROUND_TIME_SECONDS * 60,
    phaseT: 0,
    banner: null,
    hitstop: 0,
    shakeT: 0,
    shakeMag: 0,
    time: 0,
    winner: null,
    roundWinner: null,
    drawRound: false,
  };
}

function setBanner(match, text, sub, frames) {
  match.banner = { text, sub: sub || '', t: frames, maxT: frames };
}

/** Start a fresh match: wins cleared, round 1 begins. */
export function startMatch(match, cpuEnabled) {
  match.cpuEnabled = cpuEnabled;
  match.fighters[0].roundsWon = 0;
  match.fighters[1].roundsWon = 0;
  match.roundNum = 1;
  match.winner = null;
  match.projectiles.list.length = 0;
  match.particles.list.length = 0;
  startRound(match);
}

/** Set both fighters on their marks and open the round with its banner. */
export function startRound(match) {
  resetFighter(match.fighters[0], SPAWN_P1_X, 1);
  resetFighter(match.fighters[1], SPAWN_P2_X, -1);
  match.projectiles.list.length = 0;
  match.timerFrames = ROUND_TIME_SECONDS * 60;
  match.phase = PHASE_INTRO;
  match.phaseT = INTRO_FRAMES;
  match.hitstop = 0;
  match.shakeT = 0;
  match.roundWinner = null;
  match.drawRound = false;
  setBanner(match, `ROUND ${match.roundNum}`, 'First to two rounds takes the match', INTRO_FRAMES);
  match.audio.playBell();
}

/** The round is over: name the winner (or a draw) and show the banner. */
function endRound(match, winner, reason) {
  match.phase = PHASE_ROUND_END;
  match.phaseT = ROUND_END_FRAMES;
  match.roundWinner = winner;
  if (winner) {
    winner.roundsWon += 1;
    winner.state = STATE_WIN;
    const loser = match.fighters.find((fighter) => fighter !== winner);
    if (reason === 'ko') loser.state = STATE_KO;
    setBanner(
      match,
      reason === 'ko' ? 'K.O.!' : 'TIME UP',
      reason === 'ko'
        ? `${winner.name} takes round ${match.roundNum}`
        : `${winner.name} leads on health — round ${match.roundNum}`,
      ROUND_END_FRAMES,
    );
    if (reason === 'ko') match.audio.playKo();
    else match.audio.playBell();
  } else {
    match.drawRound = true;
    setBanner(match, 'TIME UP', 'Even on health — the round is a draw', ROUND_END_FRAMES);
    match.audio.playBell();
  }
}

/** Decide the round when the timer hits zero. */
function timeUp(match) {
  const [first, second] = match.fighters;
  if (first.health === second.health) endRound(match, null, 'time');
  else endRound(match, first.health > second.health ? first : second, 'time');
}

/**
 * Apply one hit to `defender` from `attacker`'s `move`. Handles blocking
 * (chip damage and blockstun), clean hits (hitstop, knockback, launch and
 * knockdown), meter, sparks, damage numbers and the K.O. that ends a round.
 */
function resolveHit(match, attacker, defender, move) {
  const blocked = defender.blocking
    && defender.onGround
    && defender.state !== STATE_KNOCKDOWN
    && defender.state !== STATE_LAUNCHED
    && defender.state !== STATE_KO
    && defender.facing === -attacker.facing;
  const body = fighterBodyBox(defender);
  const hitX = attacker.facing > 0 ? body.x + 6 : body.x + body.width - 6;
  const hitY = body.y + body.height * 0.45;

  if (blocked) {
    const chip = Math.max(1, Math.round(move.damage * 0.1));
    defender.health = Math.max(0, defender.health - chip);
    defender.state = STATE_BLOCKSTUN;
    defender.stateT = move.blockstun;
    defender.vx = attacker.facing * 1.5;
    attacker.meter = Math.min(MAX_METER, attacker.meter + move.damage * 0.3);
    defender.meter = Math.min(MAX_METER, defender.meter + move.damage * 0.2);
    spawnBlockSpark(match.particles, hitX, hitY, '#8fd0ff');
    spawnDamageNumber(match.particles, hitX, hitY - 30, String(chip), '#b8b8c8');
    match.audio.playBlock();
    match.hitstop = Math.max(match.hitstop, 2);
    if (defender.health <= 0) endRound(match, attacker, 'ko');
    return;
  }

  defender.health = Math.max(0, defender.health - move.damage);
  attacker.meter = Math.min(MAX_METER, attacker.meter + move.damage * 0.6);
  defender.meter = Math.min(MAX_METER, defender.meter + move.damage * 0.4);
  spawnHitSpark(match.particles, hitX, hitY, move.kind === 'special' ? '#ff8c1a' : '#ffe066');
  spawnDamageNumber(match.particles, hitX, hitY - 30, String(move.damage), '#ffe066');
  match.audio.playHit(move.damage);
  match.hitstop = Math.max(match.hitstop, move.hitstop);
  if (move.damage >= 10) {
    match.shakeT = 6;
    match.shakeMag = move.damage >= 12 ? 5 : 3;
  }
  defender.vx = attacker.facing * move.knockback;
  if (move.launch > 0) {
    defender.state = STATE_LAUNCHED;
    defender.vy = -move.launch;
    defender.onGround = false;
  } else if (move.knockdown) {
    defender.state = STATE_KNOCKDOWN;
    defender.stateT = KNOCKDOWN_FRAMES;
    spawnDust(match.particles, defender.x + defender.def.width / 2, FIELD.groundY);
  } else {
    defender.state = STATE_HITSTUN;
    defender.stateT = move.hitstun;
  }
  if (defender.health <= 0) endRound(match, attacker, 'ko');
}

/** Keep the fighters from walking through each other. */
function separateFighters(match) {
  const [first, second] = match.fighters;
  if (!first.onGround || !second.onGround) return;
  const a = fighterBodyBox(first);
  const b = fighterBodyBox(second);
  if (a.y + a.height <= b.y || b.y + b.height <= a.y) return;
  const overlap = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  if (overlap <= 0) return;
  const push = overlap / 2 + 0.5;
  if (first.x < second.x) {
    first.x = Math.max(24, first.x - push);
    second.x = Math.min(FIELD.width - 24 - second.def.width, second.x + push);
  } else {
    first.x = Math.min(FIELD.width - 24 - first.def.width, first.x + push);
    second.x = Math.max(24, second.x - push);
  }
}

function fighterHooks(match) {
  return {
    onJump(fighter) {
      match.audio.playJump();
      spawnDust(match.particles, fighter.x + fighter.def.width / 2, FIELD.groundY);
    },
    onDenied() {
      match.audio.playDenied();
    },
    onSpecialFired(fighter) {
      const y = fighter.y - fighter.def.height * 0.62;
      const x = fighter.x + fighter.def.width / 2 + fighter.facing * (fighter.def.width / 2 + 12);
      spawnFireball(
        match.projectiles, fighter, x, y, fighter.facing,
        fighter.def.moves.special.damage,
        fighter.def.id === 'kira' ? '#ff8c1a' : '#4fa8ff',
      );
      match.audio.playFireball();
    },
    onLand(fighter) {
      match.audio.playLand();
      spawnDust(match.particles, fighter.x + fighter.def.width / 2, FIELD.groundY);
    },
  };
}

/**
 * Advance the match one fixed step. `input` is the input object with
 * snapshots() and endStep(); it is only read while a round is being fought.
 */
export function updateMatch(match, input) {
  match.time += 1;
  if (match.banner && match.banner.t > 0) match.banner.t -= 1;
  if (match.shakeT > 0) match.shakeT -= 1;

  // A drifting ember every few frames keeps the rooftop alive.
  if (match.time % 14 === 0) {
    spawnEmber(match.particles, 60 + Math.random() * (FIELD.width - 120), FIELD.groundY - 10);
  }

  switch (match.phase) {
    case PHASE_TITLE: {
      for (const fighter of match.fighters) fighter.idlePhase += 0.05;
      updateParticles(match.particles);
      return;
    }
    case PHASE_INTRO: {
      match.phaseT -= 1;
      updateParticles(match.particles);
      if (match.phaseT <= 0) {
        match.phase = PHASE_FIGHT;
        setBanner(match, 'FIGHT!', '', FIGHT_BANNER_FRAMES);
        match.audio.playBell();
      }
      return;
    }
    case PHASE_FIGHT: {
      match.timerFrames -= 1;
      if (match.timerFrames <= 0) {
        timeUp(match);
        updateParticles(match.particles);
        return;
      }
      // Hitstop freezes the fighters and the fireballs, not the clock.
      if (match.hitstop > 0) {
        match.hitstop -= 1;
        return;
      }
      const snapshots = input.snapshots();
      const hooks = fighterHooks(match);
      const p2 = match.cpuEnabled
        ? decideCpuInput(match.cpu, match.fighters[1], match.fighters[0], match.projectiles)
        : snapshots[1];
      updateFighter(match.fighters[0], snapshots[0], match.fighters[1], hooks);
      updateFighter(match.fighters[1], p2, match.fighters[0], hooks);
      input.endStep();
      separateFighters(match);

      // Melee hits: an active attack box overlapping the other fighter.
      for (let a = 0; a < 2; a += 1) {
        if (match.phase !== PHASE_FIGHT) break;
        const attacker = match.fighters[a];
        const defender = match.fighters[1 - a];
        if (attacker.moveHitDone || defender.invulnT > 0) continue;
        const box = fighterAttackBox(attacker);
        if (!box) continue;
        if (boxesOverlap(box, fighterBodyBox(defender))) {
          attacker.moveHitDone = true;
          resolveHit(match, attacker, defender, attacker.move);
        }
      }

      // Fireballs: clashes and fighter hits.
      if (match.phase === PHASE_FIGHT) {
        updateProjectiles(match.projectiles, match.fighters, {
          onClash(x, y) {
            spawnClashBurst(match.particles, x, y);
            match.audio.playClash();
            match.shakeT = 5;
            match.shakeMag = 3;
          },
          onFighterHit(fireball, fighter) {
            if (fighter.invulnT > 0) return;
            resolveHit(match, fireball.owner, fighter, fireball.owner.def.moves.special);
          },
        });
      }
      updateParticles(match.particles);
      return;
    }
    case PHASE_ROUND_END: {
      match.phaseT -= 1;
      updateParticles(match.particles);
      if (match.phaseT <= 0) {
        const winner = match.fighters.find((fighter) => fighter.roundsWon >= ROUNDS_TO_WIN);
        if (winner) {
          match.phase = PHASE_MATCH_END;
          match.winner = winner;
          setBanner(match, `${winner.name} WINS!`, 'Press R to rematch — Enter for the title screen', 3600);
          match.audio.playBell();
        } else {
          if (!match.drawRound) match.roundNum += 1;
          startRound(match);
        }
      }
      return;
    }
    case PHASE_MATCH_END: {
      updateParticles(match.particles);
      return;
    }
    default:
      return;
  }
}

/** Seconds left on the round timer, rounded up for the HUD. */
export function timerSeconds(match) {
  return Math.max(0, Math.ceil(match.timerFrames / 60));
}

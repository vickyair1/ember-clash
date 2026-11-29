// The CPU opponent for player 2: a simple but readable fighter. It closes
// distance when far, picks an attack when in reach, blocks when the opponent
// winds up, jumps now and then, and throws a fireball when it has the meter
// and the range. Decisions change on a short timer so it reads as a player,
// not a script.

import { emptySnapshot } from './input.js';

export function createCpu() {
  return {
    /** Frames until the current decision is reconsidered. */
    thinkT: 0,
    /** What it is doing right now: 'approach', 'attack', 'retreat', 'block', 'jump'. */
    mode: 'approach',
    /** Which attack it chose for this decision. */
    attack: null,
    /** Whether the chosen attack has been pressed yet. */
    attackPressed: false,
    /** Frames it keeps holding block once it starts. */
    blockT: 0,
  };
}

/**
 * Decide player 2's input for one frame. `self` and `foe` are the fighters;
 * `projectiles` is the live projectile list. Returns a snapshot in the same
 * shape input.js produces.
 */
export function decideCpuInput(cpu, self, foe, projectiles) {
  const input = emptySnapshot();
  const gap = foe.x + foe.def.width / 2 - (self.x + self.def.width / 2);
  const distance = Math.abs(gap);
  const direction = gap > 0 ? 1 : -1;
  const foeAttacking = foe.state === 'attack' && foe.moveT < (foe.move ? foe.move.startup : 99);
  const foeFireballComing = projectiles.list.some(
    (fireball) => fireball.owner !== self && Math.sign(fireball.vx) === Math.sign(gap),
  );

  cpu.thinkT -= 1;
  if (cpu.thinkT <= 0) {
    cpu.thinkT = 18 + Math.floor(Math.random() * 22);
    const roll = Math.random();
    if (foeAttacking && roll < 0.55) {
      cpu.mode = 'block';
      cpu.blockT = 16 + Math.floor(Math.random() * 14);
    } else if (distance > 320 && self.meter >= 25 && roll < 0.4) {
      cpu.mode = 'attack';
      cpu.attack = 'special';
    } else if (distance > 150) {
      cpu.mode = roll < 0.12 ? 'jump' : 'approach';
    } else if (distance > 105) {
      cpu.mode = 'approach';
      cpu.attack = null;
    } else {
      cpu.mode = 'attack';
      const pick = Math.random();
      cpu.attack = pick < 0.3 ? 'jab' : pick < 0.55 ? 'kick' : pick < 0.75 ? 'sweep'
        : pick < 0.9 ? 'uppercut' : 'special';
    }
    cpu.attackPressed = false;
  }

  // An incoming fireball is always worth blocking for a moment.
  if (foeFireballComing && distance > 120 && Math.random() < 0.7) {
    cpu.mode = 'block';
    cpu.blockT = Math.max(cpu.blockT, 12);
  }

  if (cpu.mode === 'block' || cpu.blockT > 0) {
    if (cpu.blockT > 0) cpu.blockT -= 1;
    // Hold away from the opponent: that is the block.
    if (direction > 0) input.left = true;
    else input.right = true;
    input.down = Math.random() < 0.3;
    return input;
  }

  if (cpu.mode === 'jump') {
    input.jump = true;
    if (direction > 0) input.right = true;
    else input.left = true;
    cpu.mode = 'approach';
    return input;
  }

  if (cpu.mode === 'approach') {
    if (direction > 0) input.right = true;
    else input.left = true;
    return input;
  }

  if (cpu.mode === 'attack' && cpu.attack) {
    if (!cpu.attackPressed) {
      cpu.attackPressed = true;
      input[cpu.attack] = true;
    }
    // Step into range for a kick or a sweep.
    if ((cpu.attack === 'kick' || cpu.attack === 'sweep') && distance > 90) {
      if (direction > 0) input.right = true;
      else input.left = true;
    }
    return input;
  }

  return input;
}

// Ember Clash — the CPU opponent. One clear job: decide a human-like input
// for player 2 — approach, strike in range, block, jump and spend meter.

import { MOVES } from './config.js';

export class CpuBrain {
  constructor() {
    this.nextThink = 0;
    this.plan = null; // { kind: 'approach'|'attack'|'block'|'retreat'|'jump'|'special', until }
    this.aggression = 0.55;
  }

  reset() { this.nextThink = 0; this.plan = null; }

  // Returns an input object shaped like input.js's readPlayer() result.
  decide(me, foe, now, projectiles) {
    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x ? 1 : -1;
    const incoming = projectiles.find((p) => p.owner !== me && Math.sign(p.vx) !== toward);
    const input = {
      left: false, right: false, forward: false, back: false,
      jump: false, block: false, crouch: false,
      jab: false, kick: false, sweep: false, uppercut: false, special: false,
    };
    if (me.busy || me.state === 'ko') return input;

    // Re-plan every ~12 frames, sooner when a fireball is incoming.
    if (now >= this.nextThink || (incoming && (!this.plan || this.plan.kind !== 'block'))) {
      this.nextThink = now + 10 + Math.floor(Math.random() * 10);
      const roll = Math.random();
      if (incoming && Math.abs(incoming.x - me.x) < 260) {
        this.plan = { kind: Math.random() < 0.6 ? 'block' : 'jump', until: now + 22 };
      } else if (foe.state === 'attack' && dist < 150 && roll < 0.55) {
        this.plan = { kind: 'block', until: now + 14 + Math.floor(Math.random() * 10) };
      } else if (dist > 340 && me.meter >= 25 && roll < 0.35) {
        this.plan = { kind: 'special', until: now + 6 };
      } else if (dist > MOVES.kick.reach) {
        this.plan = { kind: 'approach', until: now + 30 };
      } else if (foe.airborne && dist < 130 && roll < 0.5) {
        this.plan = { kind: 'uppercut', until: now + 6 };
      } else if (dist < 110) {
        const pick = Math.random();
        this.plan = { kind: pick < 0.45 ? 'jab' : pick < 0.8 ? 'kick' : 'sweep', until: now + 8 };
      } else if (roll < 0.12) {
        this.plan = { kind: 'jump', until: now + 6 };
      } else if (roll < 0.2) {
        this.plan = { kind: 'retreat', until: now + 18 };
      } else {
        this.plan = { kind: 'approach', until: now + 20 };
      }
    }

    const plan = this.plan;
    if (!plan || now > plan.until) return input;
    switch (plan.kind) {
      case 'approach':
        if (toward === 1) input.right = true; else input.left = true;
        input.forward = true;
        break;
      case 'retreat':
        if (toward === 1) input.left = true; else input.right = true;
        input.back = true;
        break;
      case 'block':
        input.block = true;
        if (toward === 1) input.left = true; else input.right = true;
        input.back = true;
        break;
      case 'jump':
        input.jump = true;
        if (toward === 1) input.right = true; else input.left = true;
        break;
      case 'jab': input.jab = true; break;
      case 'kick': input.kick = true; break;
      case 'sweep': input.sweep = true; input.crouch = true; input.block = true; break;
      case 'uppercut': input.uppercut = true; break;
      case 'special': input.special = true; break;
    }
    return input;
  }
}

// Ember Clash — the fighter. One clear job: physics, the move state machine,
// hit/block resolution and damage. Rendering lives in render.js.

import {
  VIEW_W, GROUND_Y, GRAVITY, WALK_SPEED, JUMP_V, STAGE_LEFT, STAGE_RIGHT,
  MOVES, MAX_HEALTH, MAX_METER, SPECIAL_COST, BLOCK_CHIP,
  METER_ON_TAKE_HIT, METER_ON_BLOCK,
} from './config.js';
import { sfx } from './audio.js';

let nextId = 1;

export class Fighter {
  constructor(def, x, facing) {
    this.id = nextId++;
    this.def = def;
    this.name = def.name;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.state = 'idle'; // idle|walk|jump|crouch|block|attack|hit|blockstun|ko|win
    this.move = null;    // active MOVES key while attacking
    this.moveFrame = 0;
    this.moveHasHit = false;
    this.stateFrame = 0;
    this.stun = 0;
    this.knockdown = false;
    this.roundsWon = 0;
    this.width = 64;
    this.height = 168;
    this.walkPhase = Math.random() * 6;
    this.flash = 0;      // white damage flash frames
    this.airborne = false;
    this.poseHold = null; // screenshot staging: freeze in a named pose
  }

  get alive() { return this.health > 0; }
  get busy() { return this.state === 'attack' || this.state === 'hit' || this.state === 'blockstun' || this.state === 'ko'; }
  get crouching() { return this.state === 'crouch' || (this.state === 'attack' && this.move === 'sweep'); }
  get blocking() { return this.state === 'block' || this.state === 'blockstun'; }

  hurtHeight() { return this.crouching || this.state === 'ko' ? 96 : this.height; }
  hurtTop() { return this.y - this.hurtHeight(); }

  startMove(name) {
    const data = MOVES[name];
    if (!data) return false;
    if (name === 'fireball' && this.meter < SPECIAL_COST) return false;
    if (name === 'fireball') this.meter -= SPECIAL_COST;
    this.state = 'attack';
    this.move = name;
    this.moveFrame = 0;
    this.moveHasHit = false;
    this.stateFrame = 0;
    if (name === 'fireball') sfx.fireball();
    else sfx.whoosh();
    return true;
  }

  // The strike's active reach box, only during its active frames.
  strikeBox() {
    if (this.state !== 'attack' || !this.move) return null;
    const data = MOVES[this.move];
    if (this.moveFrame < data.startup || this.moveFrame >= data.startup + data.active) return null;
    const reach = data.reach;
    const x0 = this.facing === 1 ? this.x : this.x - reach;
    const top = this.move === 'sweep' || this.move === 'kick' ? this.y - 70 : this.y - 128;
    const bottom = this.move === 'uppercut' ? this.y - 168 : this.y - 20;
    return { x0, x1: x0 + reach, top, bottom };
  }

  takeHit(moveName, attacker, effects) {
    const data = MOVES[moveName];
    if (this.state === 'ko') return;
    const dmg = Math.round(data.damage * attacker.def.damageMul);
    if (this.blocking && this.facing !== attacker.facing) {
      // Blocked: chip damage, blockstun, pushback, no health loss beyond chip.
      this.health = Math.max(0, this.health - BLOCK_CHIP);
      this.state = 'blockstun';
      this.stun = data.blockstun;
      this.stateFrame = 0;
      this.vx = attacker.facing * 3.5;
      this.meter = Math.min(MAX_METER, this.meter + METER_ON_BLOCK);
      effects.onBlock(this, attacker);
      sfx.block();
      return;
    }
    this.health = Math.max(0, this.health - dmg);
    this.meter = Math.min(MAX_METER, this.meter + METER_ON_TAKE_HIT);
    attacker.meter = Math.min(MAX_METER, attacker.meter + data.meter);
    this.flash = 5;
    if (this.health <= 0) {
      this.state = 'ko';
      this.knockdown = true;
      this.vx = attacker.facing * 7;
      this.vy = -6;
      this.stateFrame = 0;
      effects.onKo(this, attacker, dmg);
      return;
    }
    this.state = 'hit';
    this.stun = data.hitstun;
    this.stateFrame = 0;
    this.vx = attacker.facing * data.knockback;
    if (data.launch) this.vy = -9;
    if (data.knockdown) { this.knockdown = true; this.vy = -7; }
    effects.onHit(this, attacker, dmg, data);
    if (dmg >= 7) sfx.heavyHit(); else sfx.hit(1);
  }

  update(input, opponent, world) {
    this.stateFrame++;
    if (this.flash > 0) this.flash--;
    if (this.poseHold) return; // staged screenshot pose: frozen

    // Stun states count down, then recover.
    if (this.state === 'hit' || this.state === 'blockstun') {
      if (--this.stun <= 0) {
        if (this.knockdown) { this.state = 'idle'; this.knockdown = false; }
        else this.state = 'idle';
        this.stateFrame = 0;
      }
    }

    // Attack: advance the move, spawn its projectile, end into recovery.
    if (this.state === 'attack' && this.move) {
      const data = MOVES[this.move];
      this.moveFrame++;
      if (this.move === 'fireball' && this.moveFrame === data.startup) {
        world.spawnProjectile(this);
      }
      if (this.moveFrame >= data.startup + data.active + data.recovery) {
        this.state = 'idle';
        this.move = null;
        this.stateFrame = 0;
      }
    }

    // Free actions only when not busy.
    if (!this.busy && this.state !== 'win') {
      if (input.jump && !this.airborne) {
        this.vy = JUMP_V;
        this.airborne = true;
        this.state = 'jump';
        this.stateFrame = 0;
        sfx.jump();
      } else if (input.special) {
        this.startMove('fireball');
      } else if (input.uppercut) {
        this.startMove('uppercut');
      } else if (input.sweep && (input.crouch || input.block)) {
        this.startMove('sweep');
      } else if (input.jab) {
        this.startMove('jab');
      } else if (input.kick) {
        this.startMove('kick');
      } else if (input.block) {
        this.state = input.crouch ? 'crouch' : 'block';
        this.vx = 0;
      } else if (input.left || input.right) {
        const dir = input.left ? -1 : 1;
        // Walking into the opponent is blocked by body push (resolved in match).
        this.vx = dir * WALK_SPEED * this.def.speed;
        this.state = 'walk';
        this.walkPhase += 0.22;
      } else {
        this.vx = 0;
        this.state = this.airborne ? 'jump' : 'idle';
      }
      // Holding back while standing blocks (fighting-game convention).
      if (this.state === 'idle' && input.back && !input.forward) this.state = 'block';
    }

    // Vertical physics.
    if (this.airborne || this.y < GROUND_Y) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.airborne = false;
        if (this.state === 'jump') { this.state = 'idle'; this.stateFrame = 0; }
        if (this.state === 'ko' && this.knockdown) { this.vx = 0; }
      }
    }

    // Horizontal motion + stage bounds + facing the opponent.
    this.x += this.vx;
    if (!this.busy) this.vx *= 0.6;
    this.x = Math.max(STAGE_LEFT + 30, Math.min(STAGE_RIGHT - 30, this.x));
    if (this.state !== 'ko' && !this.busy) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }
  }

  resetRound(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.state = 'idle';
    this.move = null;
    this.moveFrame = 0;
    this.stun = 0;
    this.knockdown = false;
    this.flash = 0;
    this.airborne = false;
    this.poseHold = null;
  }
}

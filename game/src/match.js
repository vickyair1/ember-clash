// Ember Clash — the match. One clear job: rounds, the timer, strike and
// projectile resolution, body push, KO and the win screen.

import {
  VIEW_W, ROUND_TIME, ROUNDS_TO_WIN, STAGE_LEFT, STAGE_RIGHT, GROUND_Y,
} from './config.js';
import { Fighter } from './fighter.js';
import { FIGHTERS } from './config.js';
import { Projectile } from './projectiles.js';
import { Particles } from './particles.js';
import { CpuBrain } from './ai.js';
import { sfx } from './audio.js';

const INTRO_FRAMES = 70;   // "ROUND n"
const FIGHT_FRAMES = 36;   // "FIGHT!"
const ROUND_END_FRAMES = 110;
const BODY_MIN = 58;       // fighters cannot pass through each other

export class Match {
  constructor() {
    this.p1 = new Fighter(FIGHTERS.kira, 420, 1);
    this.p2 = new Fighter(FIGHTERS.bram, 860, -1);
    this.projectiles = [];
    this.particles = new Particles();
    this.cpu = new CpuBrain();
    this.cpuOn = true;
    this.phase = 'title'; // title|intro|fight|roundEnd|matchEnd|shot
    this.round = 1;
    this.timeLeft = ROUND_TIME;
    this.phaseFrame = 0;
    this.clock = 0;
    this.banner = null;   // { big, sub, until }
    this.winner = null;
    this.muted = false;
    this.paused = false;
    this.effects = {
      onHit: (victim, attacker, dmg, data) => {
        const hx = attacker.x + attacker.facing * 70;
        const hy = victim.y - 110;
        this.particles.spark(hx, hy, '#ffd23e', 16, 7);
        this.particles.damageNumber(hx, hy - 30, `-${dmg}`);
        this.particles.addShake(5);
        this.particles.addHitstop(data.hitstop);
        this.particles.dust(victim.x, GROUND_Y, 4);
      },
      onBlock: (victim, attacker) => {
        const hx = attacker.x + attacker.facing * 62;
        this.particles.spark(hx, victim.y - 115, '#9fd8ff', 8, 4);
        this.particles.addHitstop(2);
        this.particles.addShake(2);
      },
      onKo: (victim, attacker, dmg) => {
        this.particles.spark(victim.x, victim.y - 100, '#ff5a3c', 30, 10);
        this.particles.ring(victim.x, victim.y - 80, '#ffd23e');
        this.particles.addShake(14);
        this.particles.addHitstop(10);
        sfx.ko();
      },
      onProjectileHit: (proj) => {
        this.particles.spark(proj.x, proj.y, proj.color, 18, 8);
        this.particles.addShake(4);
      },
    };
  }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.winner = null;
    this.startRound();
    sfx.bell();
  }

  startRound() {
    this.p1.resetRound(420, 1);
    this.p2.resetRound(860, -1);
    this.projectiles = [];
    this.timeLeft = ROUND_TIME;
    this.phase = 'intro';
    this.phaseFrame = 0;
    this.banner = { big: `ROUND ${this.round}`, sub: 'first to 2 rounds wins', until: INTRO_FRAMES };
    this.cpu.reset();
  }

  spawnProjectile(fighter) {
    const dir = fighter.facing;
    const proj = new Projectile(
      fighter, fighter.x + dir * 66, fighter.y - 118, dir,
      fighter.def.specialColor, 8,
    );
    this.projectiles.push(proj);
    this.particles.ring(proj.x, proj.y, fighter.def.specialColor);
  }

  // Resolve one attacker's strike box against the defender's body.
  resolveStrike(attacker, defender) {
    const box = attacker.strikeBox();
    if (!box || attacker.moveHasHit) return;
    const top = defender.hurtTop();
    const overlapsX = box.x1 > defender.x - 32 && box.x0 < defender.x + 32;
    const overlapsY = box.bottom > top && box.top < defender.y;
    if (overlapsX && overlapsY) {
      attacker.moveHasHit = true;
      defender.takeHit(attacker.move, attacker, this.effects);
    }
  }

  pushBodies() {
    const a = this.p1, b = this.p2;
    const gap = b.x - a.x;
    if (Math.abs(gap) < BODY_MIN && Math.abs(a.y - b.y) < 60) {
      const push = (BODY_MIN - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      a.x = Math.max(STAGE_LEFT + 30, a.x - push * dir);
      b.x = Math.min(STAGE_RIGHT - 30, b.x + push * dir);
    }
  }

  checkRoundEnd() {
    if (this.phase !== 'fight') return;
    const a = this.p1, b = this.p2;
    let roundWinner = null;
    let reason = '';
    if (!a.alive && !b.alive) { roundWinner = a.health === b.health ? null : (a.health > b.health ? a : b); reason = 'DOUBLE K.O.!'; }
    else if (!a.alive) { roundWinner = b; reason = 'K.O.!'; }
    else if (!b.alive) { roundWinner = a; reason = 'K.O.!'; }
    else if (this.timeLeft <= 0) {
      reason = 'TIME UP';
      roundWinner = a.health === b.health ? null : (a.health > b.health ? a : b);
    }
    if (!roundWinner && reason === '') return;
    if (roundWinner) {
      roundWinner.roundsWon++;
      roundWinner.state = 'win';
      roundWinner.stateFrame = 0;
      if (roundWinner.roundsWon >= ROUNDS_TO_WIN) {
        this.winner = roundWinner;
        this.phase = 'matchEnd';
        this.phaseFrame = 0;
        this.banner = { big: reason === 'TIME UP' ? 'TIME UP' : 'K.O.!', sub: `${roundWinner.name} WINS THE MATCH`, until: Infinity };
        sfx.roundWin();
        return;
      }
    }
    this.phase = 'roundEnd';
    this.phaseFrame = 0;
    this.banner = {
      big: reason,
      sub: roundWinner ? `${roundWinner.name} takes round ${this.round}` : 'a draw — replay the round',
      until: ROUND_END_FRAMES,
    };
    if (roundWinner) sfx.roundWin();
  }

  update(input1, input2) {
    this.clock++;
    if (this.phase === 'shot') {
      // Staged screenshot: only particles animate.
      this.particles.update();
      return;
    }
    if (this.phase === 'title' || this.paused) {
      this.particles.update();
      return;
    }
    // Hitstop freezes the world but not the particles' own clock.
    if (!this.particles.update()) return;

    this.phaseFrame++;
    if (this.phase === 'intro') {
      if (this.phaseFrame >= INTRO_FRAMES) {
        this.phase = 'fight';
        this.phaseFrame = 0;
        this.banner = { big: 'FIGHT!', sub: '', until: FIGHT_FRAMES };
        sfx.bell();
      }
      this.idleUpdate();
      return;
    }
    if (this.phase === 'roundEnd') {
      this.idleUpdate();
      if (this.phaseFrame >= ROUND_END_FRAMES) {
        this.round++;
        this.startRound();
      }
      return;
    }
    if (this.phase === 'matchEnd') {
      this.idleUpdate();
      return;
    }

    // Fight phase.
    if (this.phaseFrame % 60 === 0) this.timeLeft--;
    const in2 = this.cpuOn ? this.cpu.decide(this.p2, this.p1, this.clock, this.projectiles) : input2;
    this.p1.update(input1, this.p2, this);
    this.p2.update(in2, this.p1, this);
    this.pushBodies();
    this.resolveStrike(this.p1, this.p2);
    this.resolveStrike(this.p2, this.p1);

    // Projectiles: move, clash, hit.
    for (const proj of this.projectiles) proj.update(proj.owner === this.p1 ? this.p2 : this.p1, this.effects);
    for (let i = 0; i < this.projectiles.length; i++) {
      for (let j = i + 1; j < this.projectiles.length; j++) {
        const a = this.projectiles[i], b = this.projectiles[j];
        if (a.owner !== b.owner && Math.abs(a.x - b.x) < 34 && Math.abs(a.y - b.y) < 40) {
          a.dead = b.dead = true;
          this.particles.spark((a.x + b.x) / 2, (a.y + b.y) / 2, '#ffffff', 20, 8);
          this.particles.ring((a.x + b.x) / 2, (a.y + b.y) / 2, '#ffd23e');
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);
    this.checkRoundEnd();
  }

  // During intro / round-end / match-end the fighters idle (or hold win/KO).
  idleUpdate() {    for (const f of [this.p1, this.p2]) {
      f.stateFrame++;
      if (f.state === 'win' || f.state === 'ko') continue;
      if (f.state !== 'idle') { f.state = 'idle'; f.move = null; }
      f.walkPhase += 0.02;
    }
  }
}

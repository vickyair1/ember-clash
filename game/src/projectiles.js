// Ember Clash — projectiles. One clear job: the special-move fireballs,
// their flight, clashing and impact on the opposing fighter.

import { GROUND_Y, STAGE_LEFT, STAGE_RIGHT } from './config.js';

export class Projectile {
  constructor(owner, x, y, dir, color, damage) {
    this.owner = owner;
    this.x = x;
    this.y = y;
    this.vx = dir * 8.5;
    this.color = color;
    this.damage = damage;
    this.radius = 26;
    this.dead = false;
    this.trail = [];
  }

  update(opponent, effects) {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 8) this.trail.shift();
    this.x += this.vx;
    // Hits the opposing fighter's body.
    if (!this.dead && Math.abs(this.x - opponent.x) < this.radius + 30 &&
        this.y > opponent.hurtTop() && this.y < GROUND_Y) {
      opponent.takeHit('fireball', this.owner, effects);
      this.dead = true;
      effects.onProjectileHit(this);
      return;
    }
    if (this.x < STAGE_LEFT - 40 || this.x > STAGE_RIGHT + 40) this.dead = true;
  }

  draw(ctx) {
    // Fading flame trail.
    for (let i = 0; i < this.trail.length; i++) {
      const p = this.trail[i];
      const a = (i / this.trail.length) * 0.45;
      ctx.globalAlpha = a;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6 + i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Core + flame tongue.
    const grad = ctx.createRadialGradient(this.x, this.y, 2, this.x, this.y, this.radius + 6);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, this.color);
    grad.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8e0';
    ctx.beginPath();
    ctx.arc(this.x, this.y, 11, 0, Math.PI * 2);
    ctx.fill();
  }
}

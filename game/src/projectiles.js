// Projectiles: the fireballs each fighter's special throws across the stage.
// Two opposing fireballs that meet cancel each other in mid-air. A fireball
// that reaches a fighter is resolved exactly like a melee hit.

import { FIELD, PROJECTILE_POOL } from './config.js';
import { fighterBodyBox } from './fighter.js';

export function createProjectiles() {
  return { list: [] };
}

/** Throw a fireball from a fighter's hands, travelling in `direction`. */
export function spawnFireball(projectiles, owner, x, y, direction, damage, colour) {
  if (projectiles.list.length >= PROJECTILE_POOL) return null;
  const fireball = {
    owner,
    x,
    y,
    vx: 9.5 * direction,
    damage,
    radius: 20,
    colour,
    alive: true,
    spin: 0,
  };
  projectiles.list.push(fireball);
  return fireball;
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x
    && a.y < b.y + b.height && a.y + a.height > b.y;
}

/**
 * Move every fireball one frame and resolve clashes and fighter hits.
 * `onFighterHit(projectile, fighter)` and `onClash(x, y)` are match.js hooks.
 */
export function updateProjectiles(projectiles, fighters, hooks) {
  const list = projectiles.list;
  for (let index = 0; index < list.length; index += 1) {
    const fireball = list[index];
    if (!fireball.alive) continue;
    fireball.x += fireball.vx;
    fireball.spin += 0.35;
    // Off the stage: it fizzles out.
    if (fireball.x < -40 || fireball.x > FIELD.width + 40) {
      fireball.alive = false;
      continue;
    }
    // Clash: an opposing fireball in the same space cancels both.
    for (let other = 0; other < list.length; other += 1) {
      const rival = list[other];
      if (rival === fireball || !rival.alive || rival.owner === fireball.owner) continue;
      const dx = rival.x - fireball.x;
      const dy = rival.y - fireball.y;
      if (dx * dx + dy * dy < 1600) {
        fireball.alive = false;
        rival.alive = false;
        if (hooks.onClash) hooks.onClash((fireball.x + rival.x) / 2, (fireball.y + rival.y) / 2);
        break;
      }
    }
    if (!fireball.alive) continue;
    // Hit a fighter that is not its owner and not already down.
    for (let f = 0; f < fighters.length; f += 1) {
      const fighter = fighters[f];
      if (fighter === fireball.owner) continue;
      if (fighter.state === 'ko') continue;
      const body = fighterBodyBox(fighter);
      const ball = {
        x: fireball.x - fireball.radius,
        y: fireball.y - fireball.radius,
        width: fireball.radius * 2,
        height: fireball.radius * 2,
      };
      if (boxesOverlap(ball, body)) {
        fireball.alive = false;
        if (hooks.onFighterHit) hooks.onFighterHit(fireball, fighter);
        break;
      }
    }
  }
  // Sweep the dead out of the list.
  for (let index = list.length - 1; index >= 0; index -= 1) {
    if (!list[index].alive) list.splice(index, 1);
  }
}

export function drawProjectiles(context, projectiles) {
  const list = projectiles.list;
  for (let index = 0; index < list.length; index += 1) {
    const fireball = list[index];
    const glow = context.createRadialGradient(
      fireball.x, fireball.y, 2, fireball.x, fireball.y, fireball.radius * 2.2,
    );
    glow.addColorStop(0, '#fff3b0');
    glow.addColorStop(0.35, fireball.colour);
    glow.addColorStop(1, 'rgba(255, 90, 20, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(fireball.x, fireball.y, fireball.radius * 2.2, 0, Math.PI * 2);
    context.fill();
    // A spinning ember core.
    context.save();
    context.translate(fireball.x, fireball.y);
    context.rotate(fireball.spin);
    context.fillStyle = '#ffd76a';
    context.beginPath();
    context.moveTo(0, -fireball.radius);
    context.lineTo(fireball.radius * 0.7, 0);
    context.lineTo(0, fireball.radius);
    context.lineTo(-fireball.radius * 0.7, 0);
    context.closePath();
    context.fill();
    context.restore();
    // A short flame trail behind it.
    context.fillStyle = 'rgba(255, 140, 26, 0.55)';
    context.beginPath();
    context.moveTo(fireball.x - Math.sign(fireball.vx) * fireball.radius, fireball.y - 7);
    context.lineTo(fireball.x - Math.sign(fireball.vx) * (fireball.radius + 26), fireball.y);
    context.lineTo(fireball.x - Math.sign(fireball.vx) * fireball.radius, fireball.y + 7);
    context.closePath();
    context.fill();
  }
}

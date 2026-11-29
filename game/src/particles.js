// Particles and hit sparks: short-lived visual feedback for hits, blocks,
// fireballs, dust and floating damage numbers. Pure presentation — nothing here
// changes the match, so it can freeze during hitstop without breaking a round.

import { PARTICLE_POOL } from './config.js';

export function createParticles() {
  return { list: [] };
}

function push(particles, particle) {
  if (particles.list.length >= PARTICLE_POOL) particles.list.shift();
  particles.list.push(particle);
}

/** A star-shaped burst at a hit: fast sparks flying outward, then gone. */
export function spawnHitSpark(particles, x, y, colour) {
  for (let index = 0; index < 12; index += 1) {
    const angle = (index / 12) * Math.PI * 2;
    const speed = 3 + (index % 3) * 2.2;
    push(particles, {
      kind: 'spark', x, y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: 14, maxLife: 14, size: 3 + (index % 3), colour,
    });
  }
  push(particles, {
    kind: 'ring', x, y, vx: 0, vy: 0, life: 10, maxLife: 10, size: 6, colour,
  });
}

/** A cool blue-white burst for a blocked hit. */
export function spawnBlockSpark(particles, x, y, colour) {
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * Math.PI * 2 + 0.4;
    push(particles, {
      kind: 'spark', x, y,
      vx: Math.cos(angle) * 4, vy: Math.sin(angle) * 4,
      life: 10, maxLife: 10, size: 2.5, colour,
    });
  }
  push(particles, {
    kind: 'ring', x, y, vx: 0, vy: 0, life: 8, maxLife: 8, size: 5, colour,
  });
}

/** A big burst when two fireballs cancel each other in mid-air. */
export function spawnClashBurst(particles, x, y) {
  for (let index = 0; index < 18; index += 1) {
    const angle = (index / 18) * Math.PI * 2;
    const speed = 2 + (index % 4) * 2;
    push(particles, {
      kind: 'spark', x, y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1,
      life: 18, maxLife: 18, size: 3, colour: index % 2 === 0 ? '#ffe066' : '#8fd0ff',
    });
  }
}

/** A puff of dust where feet land or a body hits the floor. */
export function spawnDust(particles, x, y) {
  for (let index = 0; index < 6; index += 1) {
    push(particles, {
      kind: 'dust', x: x + (index - 2.5) * 8, y: y - 2,
      vx: (index - 2.5) * 0.7, vy: -0.6 - (index % 2) * 0.5,
      life: 16, maxLife: 16, size: 5 + (index % 3) * 2, colour: '#b99a7a',
    });
  }
}

/** An ember drifting up from the rooftop, for atmosphere. */
export function spawnEmber(particles, x, y) {
  push(particles, {
    kind: 'ember', x, y,
    vx: (Math.random() - 0.5) * 0.6, vy: -0.8 - Math.random() * 0.8,
    life: 90, maxLife: 90, size: 2 + Math.random() * 2, colour: '#ff9a3d',
  });
}

/** A floating damage number that rises and fades. */
export function spawnDamageNumber(particles, x, y, text, colour) {
  push(particles, {
    kind: 'text', x, y, vx: 0, vy: -1.4,
    life: 34, maxLife: 34, size: 26, colour, text,
  });
}

export function updateParticles(particles) {
  const list = particles.list;
  for (let index = list.length - 1; index >= 0; index -= 1) {
    const particle = list[index];
    particle.life -= 1;
    if (particle.life <= 0) {
      list.splice(index, 1);
      continue;
    }
    particle.x += particle.vx;
    particle.y += particle.vy;
    if (particle.kind === 'spark') {
      particle.vx *= 0.88;
      particle.vy = particle.vy * 0.88 + 0.12;
    } else if (particle.kind === 'dust') {
      particle.vx *= 0.94;
      particle.vy *= 0.94;
    } else if (particle.kind === 'ring') {
      particle.size += 2.4;
    }
  }
}

export function drawParticles(context, particles) {
  const list = particles.list;
  for (let index = 0; index < list.length; index += 1) {
    const particle = list[index];
    const alpha = Math.max(0, particle.life / particle.maxLife);
    context.globalAlpha = alpha;
    if (particle.kind === 'spark') {
      context.fillStyle = particle.colour;
      context.fillRect(
        particle.x - particle.size / 2, particle.y - particle.size / 2,
        particle.size, particle.size,
      );
    } else if (particle.kind === 'ring') {
      context.strokeStyle = particle.colour;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      context.stroke();
    } else if (particle.kind === 'dust') {
      context.fillStyle = particle.colour;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size * alpha, 0, Math.PI * 2);
      context.fill();
    } else if (particle.kind === 'ember') {
      context.fillStyle = particle.colour;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      context.fill();
    } else if (particle.kind === 'text') {
      context.font = `bold ${particle.size}px system-ui, sans-serif`;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.lineWidth = 5;
      context.strokeStyle = 'rgba(20, 8, 8, 0.85)';
      context.strokeText(particle.text, particle.x, particle.y);
      context.fillStyle = particle.colour;
      context.fillText(particle.text, particle.x, particle.y);
    }
  }
  context.globalAlpha = 1;
}

// Ember Clash — particles and screen shake. One clear job: hit sparks, dust,
// floating damage numbers and the freeze-frames that make hits feel landed.

export class Particles {
  constructor() {
    this.list = [];
    this.shake = 0;
    this.hitstop = 0;
    this.flashRed = 0;
    this.frozen = false; // staged screenshots: particles hold their pose
  }

  spark(x, y, color, n = 14, power = 6) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.4 + Math.random() * 0.6) * power;
      this.list.push({
        kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
        life: 10 + Math.random() * 8, max: 18, color, size: 2 + Math.random() * 3,
      });
    }
    // A bright star at the impact point.
    this.list.push({ kind: 'star', x, y, vx: 0, vy: 0, life: 6, max: 6, color: '#ffffff', size: 14 });
  }

  dust(x, y, n = 6) {
    for (let i = 0; i < n; i++) {
      this.list.push({
        kind: 'dust', x: x + (Math.random() - 0.5) * 30, y: y - Math.random() * 4,
        vx: (Math.random() - 0.5) * 2, vy: -0.5 - Math.random(), life: 18 + Math.random() * 10,
        max: 28, color: 'rgba(210,180,150,0.5)', size: 4 + Math.random() * 5,
      });
    }
  }

  damageNumber(x, y, text, color = '#ffe27a') {
    this.list.push({ kind: 'text', x, y, vx: 0, vy: -1.6, life: 34, max: 34, color, size: 22, text });
  }

  ring(x, y, color) {
    this.list.push({ kind: 'ring', x, y, vx: 0, vy: 0, life: 14, max: 14, color, size: 10 });
  }

  addShake(amount) { this.shake = Math.max(this.shake, amount); }
  addHitstop(frames) { this.hitstop = Math.max(this.hitstop, frames); }

  update() {
    if (this.frozen) return true; // staged shot: hold every particle in place
    if (this.hitstop > 0) { this.hitstop--; return false; } // frozen: world waits
    for (const p of this.list) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.kind === 'spark') p.vy += 0.25;
      p.life--;
    }
    this.list = this.list.filter((p) => p.life > 0);
    this.shake *= 0.82;
    if (this.shake < 0.3) this.shake = 0;
    if (this.flashRed > 0) this.flashRed--;
    return true;
  }

  shakeOffset() {
    if (this.shake < 0.3) return { x: 0, y: 0 };
    return { x: (Math.random() - 0.5) * this.shake, y: (Math.random() - 0.5) * this.shake * 0.6 };
  }

  draw(ctx) {
    for (const p of this.list) {
      const t = p.life / p.max;
      if (p.kind === 'spark') {
        ctx.globalAlpha = t;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * 0.6;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 1.6, p.y - p.vy * 1.6);
        ctx.stroke();
      } else if (p.kind === 'star') {
        ctx.globalAlpha = t;
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(0.6);
        const r = p.size * (1.6 - t);
        ctx.fillRect(-r, -2, r * 2, 4);
        ctx.fillRect(-2, -r, 4, r * 2);
        ctx.restore();
      } else if (p.kind === 'dust') {
        ctx.globalAlpha = t * 0.8;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 + (1 - t)), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'ring') {
        ctx.globalAlpha = t;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + (1 - t) * 46, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'text') {
        ctx.globalAlpha = Math.min(1, t * 2);
        ctx.font = `900 ${p.size}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(0,0,0,0.8)';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      }
    }
    ctx.globalAlpha = 1;
  }
}

// Ember Clash — the stage. One clear job: draw the Sunset Rooftop Dojo
// backdrop — sky, sun, pagoda skyline, lanterns and the rooftop floor.

import { VIEW_W, VIEW_H, GROUND_Y, STAGE } from './config.js';

function pagoda(ctx, x, baseY, s, color) {
  ctx.fillStyle = color;
  // Tiered roofs, dark against the sunset.
  for (let tier = 0; tier < 3; tier++) {
    const w = (90 - tier * 22) * s;
    const y = baseY - (tier * 34 + 26) * s;
    const h = 22 * s;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 10 * s, y + h);
    ctx.lineTo(x - w / 2, y);
    ctx.lineTo(x + w / 2, y);
    ctx.lineTo(x + w / 2 + 10 * s, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - w / 2 + 8 * s, y + h, w - 16 * s, 12 * s);
  }
  ctx.fillRect(x - 6 * s, baseY - 132 * s, 12 * s, 132 * s);
}

export function drawStage(ctx, t, lanternGlow) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, STAGE.skyTop);
  sky.addColorStop(0.45, STAGE.skyMid);
  sky.addColorStop(1, STAGE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 4);

  // Low sun with a soft halo.
  const sunX = 640, sunY = 430;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255,217,122,0.9)');
  halo.addColorStop(0.4, 'rgba(255,150,80,0.35)');
  halo.addColorStop(1, 'rgba(255,150,80,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = STAGE.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 58, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,190,160,0.16)';
  for (let i = 0; i < 4; i++) {
    const cx = ((t * 0.12 + i * 340) % (VIEW_W + 320)) - 160;
    const cy = 90 + i * 55;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 110, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 60, cy + 8, 80, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant pagoda skyline.
  const horizon = GROUND_Y - 118;
  ctx.fillStyle = 'rgba(43,26,77,0.55)';
  ctx.fillRect(0, horizon + 96, VIEW_W, 22);
  pagoda(ctx, 150, horizon + 118, 0.9, 'rgba(43,26,77,0.8)');
  pagoda(ctx, 1130, horizon + 118, 1.1, 'rgba(43,26,77,0.8)');
  pagoda(ctx, 330, horizon + 118, 0.6, 'rgba(43,26,77,0.6)');
  pagoda(ctx, 950, horizon + 118, 0.7, 'rgba(43,26,77,0.6)');
  // Far rooftops.
  ctx.fillStyle = 'rgba(43,26,77,0.65)';
  for (let i = 0; i < 6; i++) {
    const x = 60 + i * 210;
    ctx.beginPath();
    ctx.moveTo(x, horizon + 118);
    ctx.lineTo(x + 40, horizon + 78);
    ctx.lineTo(x + 150, horizon + 78);
    ctx.lineTo(x + 190, horizon + 118);
    ctx.closePath();
    ctx.fill();
  }

  // Rooftop floor: tiles with a warm edge highlight.
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  floor.addColorStop(0, STAGE.roofEdge);
  floor.addColorStop(0.12, STAGE.roof);
  floor.addColorStop(1, '#241414');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x < VIEW_W; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, GROUND_Y); ctx.lineTo(x - 30, VIEW_H); ctx.stroke();
  }
  for (let y = GROUND_Y + 26; y < VIEW_H; y += 30) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,180,90,0.25)';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 3);

  // Paper lanterns on posts, swaying gently, glowing.
  drawLantern(ctx, 92, GROUND_Y, t, lanternGlow, '#ff5a3c');
  drawLantern(ctx, VIEW_W - 92, GROUND_Y, t + 40, lanternGlow, '#ff8a3c');
}

function drawLantern(ctx, x, baseY, t, glow, color) {
  const sway = Math.sin(t * 0.02) * 4;
  ctx.strokeStyle = '#1c1210';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.lineTo(x + sway, baseY - 150);
  ctx.stroke();
  const lx = x + sway, ly = baseY - 118;
  const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, 70);
  g.addColorStop(0, glow ? 'rgba(255,170,80,0.55)' : 'rgba(255,170,80,0.3)');
  g.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = g;
  ctx.fillRect(lx - 70, ly - 70, 140, 140);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(lx, ly, 26, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,10,0,0.7)';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.ellipse(lx, ly + i * 12, 24 - Math.abs(i) * 4, 30, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#2b1206';
  ctx.fillRect(lx - 8, ly - 40, 16, 8);
  ctx.fillRect(lx - 8, ly + 32, 16, 8);
}

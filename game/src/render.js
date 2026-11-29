// Ember Clash — rendering. One clear job: draw the fighters as animated vector
// characters, the HUD (health, timer, pips, meter) and the banners/title.

import { VIEW_W, VIEW_H, GROUND_Y, MAX_HEALTH, MAX_METER, SPECIAL_COST, MOVES } from './config.js';

const FONT = 'system-ui, "Segoe UI", sans-serif';

// ---- vector fighter -------------------------------------------------------
// Each fighter is drawn from a small skeleton: hip, shoulders, head, hands and
// feet move with the fighter's state, so idle, walk, strikes, block, hit and
// KO all read as different poses. Kira is slim with a headband and a katana on
// her back; Bram is broad with shoulder guards and heavy gauntlets.

function limb(ctx, x0, y0, x1, y1, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function poseFor(f) {
  // Returns joint offsets (in facing space, +x = toward the opponent).
  const t = f.stateFrame;
  const bob = Math.sin((f.walkPhase + t * 0.12) * 2) * 2;
  const base = {
    hipY: -86, shoulderY: -138, headY: -158,
    frontFoot: { x: 26, y: 0 }, backFoot: { x: -22, y: 0 },
    frontHand: { x: 30, y: -118 }, backHand: { x: -14, y: -108 },
    lean: 0, crouch: 0,
  };
  switch (f.state) {
    case 'walk': {
      const s = Math.sin(f.walkPhase * 2);
      base.frontFoot = { x: 26 + s * 16, y: -Math.max(0, Math.cos(f.walkPhase * 2)) * 10 };
      base.backFoot = { x: -22 - s * 16, y: -Math.max(0, -Math.cos(f.walkPhase * 2)) * 10 };
      base.hipY = -86 + bob * 0.4;
      break;
    }
    case 'jump':
      base.frontFoot = { x: 18, y: -34 };
      base.backFoot = { x: -16, y: -26 };
      base.frontHand = { x: 26, y: -128 };
      base.backHand = { x: -18, y: -130 };
      break;
    case 'crouch':
      base.crouch = 34;
      base.frontFoot = { x: 34, y: 0 };
      base.backFoot = { x: -30, y: 0 };
      base.frontHand = { x: 34, y: -96 };
      base.backHand = { x: -6, y: -92 };
      break;
    case 'block':
    case 'blockstun':
      base.frontHand = { x: 42, y: -128 };
      base.backHand = { x: 38, y: -104 };
      base.lean = -6;
      break;
    case 'hit':
      base.lean = -14;
      base.frontHand = { x: 10, y: -140 };
      base.backHand = { x: -26, y: -120 };
      base.frontFoot = { x: 12, y: 0 };
      break;
    case 'ko':
      return { ko: true };
    case 'win':
      base.frontHand = { x: 20, y: -196 };
      base.backHand = { x: -10, y: -150 };
      base.lean = 4;
      break;
    case 'attack': {
      const data = MOVES[f.move];
      const active = f.moveFrame >= data.startup && f.moveFrame < data.startup + data.active;
      const ext = active ? 1 : 0.55; // arm/leg extends through the active frames
      if (f.move === 'jab') {
        base.frontHand = { x: 30 + 62 * ext, y: -126 };
        base.backHand = { x: -8, y: -104 };
        base.lean = 8 * ext;
      } else if (f.move === 'kick') {
        base.frontFoot = { x: 30 + 84 * ext, y: -72 };
        base.backFoot = { x: -26, y: 0 };
        base.frontHand = { x: 6, y: -120 };
        base.lean = 10 * ext;
      } else if (f.move === 'sweep') {
        base.crouch = 40;
        base.frontFoot = { x: 30 + 76 * ext, y: -8 };
        base.backFoot = { x: -34, y: 0 };
        base.frontHand = { x: 4, y: -84 };
        base.lean = 12 * ext;
      } else if (f.move === 'uppercut') {
        base.frontHand = { x: 34, y: -196 * ext - 110 * (1 - ext) };
        base.backHand = { x: -10, y: -100 };
        base.lean = 8 * ext;
      } else if (f.move === 'fireball') {
        base.frontHand = { x: 30 + 40 * ext, y: -122 };
        base.backHand = { x: 26 + 40 * ext, y: -100 };
        base.lean = 6 * ext;
      }
      break;
    }
  }
  if (f.poseHold) {
    // Staged screenshot pose: hold the strike at full extension.
    const hold = { ...base };
    if (f.poseHold === 'kick') {
      hold.frontFoot = { x: 114, y: -72 }; hold.backFoot = { x: -26, y: 0 };
      hold.frontHand = { x: 6, y: -120 }; hold.lean = 10;
    } else if (f.poseHold === 'jab') {
      hold.frontHand = { x: 92, y: -126 }; hold.backHand = { x: -8, y: -104 }; hold.lean = 8;
    } else if (f.poseHold === 'fireball') {
      hold.frontHand = { x: 70, y: -122 }; hold.backHand = { x: 66, y: -100 }; hold.lean = 6;
    } else if (f.poseHold === 'block') {
      hold.frontHand = { x: 42, y: -128 }; hold.backHand = { x: 38, y: -104 }; hold.lean = -6;
    } else if (f.poseHold === 'win') {
      hold.frontHand = { x: 20, y: -196 }; hold.backHand = { x: -10, y: -150 }; hold.lean = 4;
    }
    return hold;
  }
  return base;
}

export function drawFighter(ctx, f) {
  const c = f.def.colors;
  const dir = f.facing;
  const x = f.x, y = f.y;
  const flash = f.flash > 0;

  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(x, GROUND_Y + 8, 52, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko' || (f.poseHold === 'ko')) {
    // Lying flat, facing up, one arm flung out.
    ctx.save();
    ctx.translate(x, GROUND_Y + 2);
    ctx.rotate(dir * 0.04);
    ctx.fillStyle = flash ? '#ffffff' : c.giDark;
    roundRect(ctx, -78, -16, 150, 30, 14);
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : c.skin;
    ctx.beginPath(); ctx.arc(88 * dir, -12, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.hair;
    ctx.beginPath(); ctx.arc(88 * dir, -16, 17, Math.PI, 0); ctx.fill();
    limb(ctx, -70, -6, -96, -30, 9, flash ? '#fff' : c.skin);
    ctx.restore();
    return;
  }

  const p = poseFor(f);
  const crouch = p.crouch || 0;
  const lean = p.lean || 0;
  const hipX = x + lean * 0.4;
  const hipY = y + p.hipY + crouch;
  const shX = x + lean;
  const shY = y + p.shoulderY + crouch;
  const headX = shX + lean * 0.3;
  const headY = y + p.headY + crouch;
  const scale = f.def.id === 'bram' ? 1.12 : 1; // Bram is broader and taller

  ctx.save();
  ctx.translate(x, 0);
  ctx.scale(dir * scale, scale);
  ctx.translate(-x, 0);

  const gi = flash ? '#ffffff' : c.gi;
  const giDark = flash ? '#ffffff' : c.giDark;
  const skin = flash ? '#ffffff' : c.skin;
  const pants = flash ? '#ffffff' : c.pants;

  // Back leg + back arm.
  limb(ctx, hipX, hipY, x + p.backFoot.x * 0.9, y + p.backFoot.y, 13, pants);
  limb(ctx, shX, shY, x + p.backHand.x * 0.85, y + p.backHand.y, 11, giDark);
  // Torso: gi top, slightly tapered, with belt.
  ctx.fillStyle = gi;
  ctx.beginPath();
  ctx.moveTo(shX - 24, shY);
  ctx.lineTo(shX + 24, shY);
  ctx.lineTo(hipX + 20, hipY + 6);
  ctx.lineTo(hipX - 20, hipY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = c.trim;
  ctx.fillRect(Math.min(shX, hipX) - 22, hipY - 2, 44, 7);
  // Belt knot.
  ctx.fillStyle = giDark;
  ctx.fillRect(hipX + 12, hipY - 4, 10, 10);
  // Kira's katana on her back; Bram's shoulder guard.
  if (f.def.id === 'kira') {
    ctx.save();
    ctx.translate(shX - 6, shY + 8);
    ctx.rotate(-0.7);
    ctx.fillStyle = '#2b1a12';
    roundRect(ctx, -4, -52, 8, 104, 4);
    ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(-6, -56, 12, 8);
    ctx.restore();
    // Headband tails fluttering behind.
    const wave = Math.sin((f.stateFrame + f.walkPhase) * 0.25) * 5;
    ctx.strokeStyle = c.trim;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(headX - 14, headY - 8);
    ctx.quadraticCurveTo(headX - 44, headY - 4 + wave, headX - 58, headY + 12 + wave);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath();
    ctx.arc(shX - 8, shY + 8, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a909c';
    ctx.beginPath();
    ctx.arc(shX - 8, shY + 8, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  // Head.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(headX, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  // Hair.
  ctx.fillStyle = flash ? '#ffffff' : c.hair;
  ctx.beginPath();
  ctx.arc(headX - 2, headY - 4, 17, Math.PI * 0.95, Math.PI * 2.02);
  ctx.fill();
  if (f.def.id === 'kira') {
    // Ponytail.
    ctx.beginPath();
    ctx.ellipse(headX - 18, headY + 6, 7, 16, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.trim;
    ctx.fillRect(headX - 16, headY - 14, 32, 5);
  } else {
    ctx.beginPath();
    ctx.ellipse(headX, headY - 12, 12, 7, 0, Math.PI, 0);
    ctx.fill();
  }
  // Eye: a determined slit facing the opponent.
  ctx.fillStyle = '#1a1210';
  ctx.fillRect(headX + 6, headY - 2, 5, 3);
  // Front leg + front arm (gauntlet for Bram).
  limb(ctx, hipX, hipY, x + p.frontFoot.x, y + p.frontFoot.y, 14, pants);
  limb(ctx, shX, shY, x + p.frontHand.x, y + p.frontHand.y, 12, gi);
  if (f.def.id === 'bram') {
    ctx.fillStyle = flash ? '#fff' : '#c8ccd4';
    ctx.beginPath();
    ctx.arc(x + p.frontHand.x, y + p.frontHand.y, 12, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(x + p.frontHand.x, y + p.frontHand.y, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Feet.
  ctx.fillStyle = '#241a12';
  ctx.fillRect(x + p.frontFoot.x - 8, y + p.frontFoot.y - 6, 20, 8);
  ctx.fillRect(x + p.backFoot.x - 8, y + p.backFoot.y - 6, 20, 8);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---- HUD ------------------------------------------------------------------

function healthBar(ctx, x, y, w, h, frac, ghostFrac, flip, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, h);
  // White trailing damage, then the live bar.
  const gw = w * ghostFrac;
  const lw = w * frac;
  ctx.fillStyle = '#f5f0dc';
  if (flip) ctx.fillRect(x, y, gw, h); else ctx.fillRect(x + w - gw, y, gw, h);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffe27a');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - lw, y, lw, h); else ctx.fillRect(x, y, lw, h);
  ctx.strokeStyle = '#ffd97a';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3);
}

function meterBar(ctx, x, y, w, frac, color, flip, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - 2, y - 2, w + 4, 16);
  ctx.fillStyle = '#12203a';
  ctx.fillRect(x, y, w, 12);
  ctx.fillStyle = color;
  const mw = w * frac;
  if (flip) ctx.fillRect(x + w - mw, y, mw, 12); else ctx.fillRect(x, y, mw, 12);
  if (frac >= SPECIAL_COST / MAX_METER) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 11px ${FONT}`;
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText(label, flip ? x + w : x, y - 6);
  }
}

export function drawHud(ctx, match) {
  const a = match.p1, b = match.p2;
  const bw = 480, bh = 26, by = 26;
  // Ghost (trailing) health lags behind live health.
  a.ghost = a.ghost ?? a.health;
  b.ghost = b.ghost ?? b.health;
  a.ghost += (a.health - a.ghost) * 0.03;
  b.ghost += (b.health - b.ghost) * 0.03;
  healthBar(ctx, 48, by, bw, bh, a.health / MAX_HEALTH, a.ghost / MAX_HEALTH, false, '#ff4d2e');
  healthBar(ctx, VIEW_W - 48 - bw, by, bw, bh, b.health / MAX_HEALTH, b.ghost / MAX_HEALTH, true, '#2f8fff');

  // Names + round pips.
  ctx.font = `900 24px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 4;
  ctx.fillText(a.name, 48, by + 52);
  ctx.textAlign = 'right';
  ctx.fillText(b.name, VIEW_W - 48, by + 52);
  ctx.shadowBlur = 0;
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < a.roundsWon ? '#ffd97a' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(56 + i * 26, by + 66, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < b.roundsWon ? '#ffd97a' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(VIEW_W - 56 - i * 26, by + 66, 8, 0, Math.PI * 2); ctx.fill();
  }

  // Timer in the centre.
  const cx = VIEW_W / 2;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.beginPath(); ctx.arc(cx, by + 14, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd97a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, by + 14, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = `900 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(match.timeLeft))), cx, by + 25);

  // Meters, bottom corners.
  meterBar(ctx, 48, VIEW_H - 44, 300, a.meter / MAX_METER, '#ff7a1a', false, `${a.def.specialName} ready — H`);
  meterBar(ctx, VIEW_W - 348, VIEW_H - 44, 300, b.meter / MAX_METER, '#4db2ff', true, `${b.def.specialName} ready`);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = `700 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('P1  A/D move · W jump · S block · F jab · G kick · V sweep · H special', 48, VIEW_H - 14);
  ctx.textAlign = 'right';
  ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · , jab · . kick · / sweep · \' special', VIEW_W - 48, VIEW_H - 14);
}

export function drawBanner(ctx, big, sub, progress) {
  // Big centre text with a scale-in; progress 0..1 of the banner's life.
  const pop = progress < 0.15 ? 0.6 + (progress / 0.15) * 0.4 : 1;
  ctx.save();
  ctx.translate(VIEW_W / 2, 300);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.font = `900 96px ${FONT}`;
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeText(big, 0, 0);
  const grad = ctx.createLinearGradient(0, -70, 0, 10);
  grad.addColorStop(0, '#ffe27a');
  grad.addColorStop(0.5, '#ff7a1a');
  grad.addColorStop(1, '#e02626');
  ctx.fillStyle = grad;
  ctx.fillText(big, 0, 0);
  if (sub) {
    ctx.font = `800 30px ${FONT}`;
    ctx.lineWidth = 8;
    ctx.strokeText(sub, 0, 52);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, 0, 52);
  }
  ctx.restore();
}

export function drawTitle(ctx, match, cpuOn) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(255,90,20,0.7)';
  ctx.shadowBlur = 30;
  ctx.font = `900 92px ${FONT}`;
  ctx.fillText('EMBER CLASH', VIEW_W / 2, 150);
  ctx.shadowBlur = 0;
  ctx.font = `700 26px ${FONT}`;
  ctx.fillStyle = '#ffd97a';
  ctx.fillText('KIRA, the Ember Blade  —  versus  —  BRAM, the Stone Fist', VIEW_W / 2, 196);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = `400 19px ${FONT}`;
  ctx.fillText('A two-player duel on the Sunset Rooftop Dojo. Best of three rounds, 60 seconds each.', VIEW_W / 2, 232);

  // Controls card.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, VIEW_W / 2 - 330, 262, 660, 150, 14);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `700 18px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('PLAYER 1 — KIRA', VIEW_W / 2 - 306, 296);
  ctx.fillText('PLAYER 2 — BRAM', VIEW_W / 2 + 30, 296);
  ctx.font = `400 16px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('A / D move · W jump · S block', VIEW_W / 2 - 306, 324);
  ctx.fillText('F jab · G kick · V sweep · T uppercut', VIEW_W / 2 - 306, 348);
  ctx.fillText('H — Ember Wave (25 meter)', VIEW_W / 2 - 306, 372);
  ctx.fillText('← / → move · ↑ jump · ↓ block', VIEW_W / 2 + 30, 324);
  ctx.fillText(', jab · . kick · / sweep · ⇧ uppercut', VIEW_W / 2 + 30, 348);
  ctx.fillText('\' — Stone Surge (25 meter)', VIEW_W / 2 + 30, 372);

  const pulse = 0.75 + Math.sin(match.clock * 0.08) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffe27a';
  ctx.font = `900 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('PRESS ENTER OR CLICK TO FIGHT', VIEW_W / 2, 462);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = `400 17px ${FONT}`;
  ctx.fillText(`C — player 2 is ${cpuOn ? 'CPU (press C for a human)' : 'HUMAN (press C for CPU)'}   ·   M — sound ${match.muted ? 'off' : 'on'}`, VIEW_W / 2, 496);
  ctx.fillText('First to win 2 rounds takes the match. Block by holding back. Meter builds as you fight.', VIEW_W / 2, 524);
}

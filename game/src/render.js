// Canvas rendering of the fighters, the HUD and the banners: the match state
// in, pixels out. Fighters are drawn as original vector figures — KIRA slim
// and red with a headband and a blade, BRAM broad and blue-grey with stone
// fists — posed by their current state, so a jab, a block and a knockdown
// each read at a glance.

import { FIELD, FONT, MAX_HEALTH, MAX_METER, PALETTE } from './config.js';
import { drawStage } from './stage.js';
import { drawParticles } from './particles.js';
import { drawProjectiles } from './projectiles.js';
import {
  PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END, PHASE_TITLE,
  timerSeconds,
} from './match.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const HUD = { top: 18, barHeight: 22, barWidth: 460, meterHeight: 9 };

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, colour, align, weight) {
    const key = `${weight || ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight || ''} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = colour;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function outlinedText(value, x, y, size, colour, align, weight) {
    const key = `${weight || ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight || ''} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.lineWidth = Math.max(3, size / 8);
    context.strokeStyle = 'rgba(16, 6, 12, 0.9)';
    context.strokeText(value, x, y);
    context.fillStyle = colour;
    context.fillText(value, x, y);
  }

  // ---- fighters -----------------------------------------------------------

  function drawFighter(fighter, time) {
    const colours = fighter.def.colours;
    const w = fighter.def.width;
    const h = fighter.def.height;
    const bob = Math.sin(fighter.idlePhase) * 2;
    const cx = fighter.x + w / 2;
    const feetY = fighter.y;
    const facing = fighter.facing;

    // Blink while invulnerable after getting up.
    if (fighter.invulnT > 0 && Math.floor(time / 5) % 2 === 0) return;

    context.save();
    context.translate(cx, feetY);
    // Drawn a touch larger than the hitbox so the fighters read at a glance.
    context.scale(facing * 1.15, 1.15);

    const knocked = fighter.state === 'knockdown' || fighter.state === 'ko';
    const launched = fighter.state === 'launched';
    const crouch = fighter.state === 'crouch'
      || (fighter.state === 'attack' && fighter.move && fighter.move.kind === 'sweep');
    const blocking = fighter.blocking
      && (fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'crouch'
        || fighter.state === 'blockstun');
    const hit = fighter.state === 'hitstun';
    const attacking = fighter.state === 'attack' && fighter.move;
    const winning = fighter.state === 'win';

    if (knocked) {
      // Lying flat on the floor, head to the left.
      context.translate(0, -14);
      context.rotate(-Math.PI / 2 * 0.96);
      drawBody(0, 0, w, h, colours, 'idle', fighter, time);
      context.restore();
      return;
    }

    const lean = hit ? -0.22 : launched ? -0.35 : attacking && fighter.move.kind === 'kick' ? 0.12 : 0;
    context.rotate(lean);
    if (launched) context.translate(0, -6);

    const pose = attacking ? fighter.move.kind
      : hit ? 'hit'
      : blocking ? 'block'
      : winning ? 'win'
      : crouch ? 'crouch'
      : fighter.state === 'walk' ? 'walk'
      : fighter.state === 'jump' ? 'jump'
      : 'idle';
    const squash = crouch ? 0.68 : 1;
    context.scale(1, squash);
    drawBody(0, bob * (pose === 'idle' ? 1 : 0), w, h, colours, pose, fighter, time);
    context.restore();
  }

  /** Draw one fighter's body facing right, feet at (0, 0). */
  function drawBody(x, y, w, h, colours, pose, fighter, time) {
    context.save();
    context.translate(x, y);
    const legSwing = pose === 'walk' ? Math.sin(fighter.walkPhase) * 14 : 0;
    const armReach = pose === 'jab' ? 46 : pose === 'uppercut' ? 30 : pose === 'special' ? 34 : 0;
    const kickReach = pose === 'kick' ? 52 : pose === 'sweep' ? 44 : 0;
    const torsoTop = -h + 26;
    const hipY = -58;

    // Back leg.
    context.strokeStyle = colours.boots;
    context.lineWidth = 13;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(-6, hipY);
    if (pose === 'kick' || pose === 'sweep') {
      context.lineTo(-14, -6);
    } else {
      context.lineTo(-10 - legSwing, -4);
    }
    context.stroke();
    // Front leg.
    context.beginPath();
    context.moveTo(8, hipY);
    if (pose === 'kick') {
      context.lineTo(8 + kickReach, -34);
    } else if (pose === 'sweep') {
      context.lineTo(8 + kickReach, -10);
    } else {
      context.lineTo(10 + legSwing, -4);
    }
    context.stroke();
    // Kick foot.
    if (pose === 'kick' || pose === 'sweep') {
      context.fillStyle = colours.boots;
      context.beginPath();
      context.arc(8 + kickReach + 6, pose === 'kick' ? -34 : -10, 8, 0, Math.PI * 2);
      context.fill();
    }

    // Torso: gi top with a belt.
    context.fillStyle = colours.gi;
    roundRect(context, -w / 2 + 4, torsoTop, w - 8, hipY - torsoTop + 6, 10);
    context.fill();
    context.fillStyle = colours.giDark;
    context.fillRect(-w / 2 + 4, hipY - 10, w - 8, 10);
    // Trim stripe down the chest.
    context.fillStyle = colours.trim;
    context.fillRect(-3, torsoTop + 6, 6, hipY - torsoTop - 12);

    // Back arm.
    context.strokeStyle = colours.giDark;
    context.lineWidth = 11;
    context.beginPath();
    context.moveTo(-w / 2 + 12, torsoTop + 16);
    context.lineTo(-w / 2 - 2, torsoTop + 44);
    context.stroke();

    // Front arm: extended for strikes, raised for a block or a win.
    context.strokeStyle = colours.skin;
    context.lineWidth = 12;
    context.beginPath();
    if (pose === 'block') {
      context.moveTo(w / 2 - 8, torsoTop + 14);
      context.lineTo(w / 2 + 16, torsoTop - 6);
      context.lineTo(w / 2 + 22, torsoTop + 22);
    } else if (pose === 'win') {
      context.moveTo(w / 2 - 8, torsoTop + 14);
      context.lineTo(w / 2 + 10, torsoTop - 34);
    } else if (pose === 'uppercut') {
      context.moveTo(w / 2 - 8, torsoTop + 14);
      context.lineTo(w / 2 + 6, torsoTop - 26);
    } else if (pose === 'special') {
      context.moveTo(w / 2 - 8, torsoTop + 14);
      context.lineTo(w / 2 + armReach, torsoTop + 8);
    } else {
      context.moveTo(w / 2 - 8, torsoTop + 14);
      context.lineTo(w / 2 + armReach, torsoTop + 22);
    }
    context.stroke();

    // Fist.
    const fistX = pose === 'block' ? w / 2 + 22
      : pose === 'win' ? w / 2 + 10
      : pose === 'uppercut' ? w / 2 + 6
      : w / 2 + armReach;
    const fistY = pose === 'block' ? torsoTop + 22
      : pose === 'win' ? torsoTop - 34
      : pose === 'uppercut' ? torsoTop - 26
      : torsoTop + 22;
    context.fillStyle = fighter.def.id === 'bram' ? '#8d97a3' : colours.skin;
    context.beginPath();
    context.arc(fistX, fistY, fighter.def.id === 'bram' ? 13 : 10, 0, Math.PI * 2);
    context.fill();

    // KIRA's blade: drawn across the back, flashing forward on a jab.
    if (fighter.def.id === 'kira') {
      context.save();
      if (pose === 'jab') {
        context.translate(w / 2 + 10, torsoTop + 22);
        context.rotate(0.5);
        context.fillStyle = '#e8eef4';
        context.fillRect(0, -3, 74, 6);
        context.fillStyle = colours.trim;
        context.fillRect(-8, -5, 8, 10);
      } else {
        context.translate(-w / 2 - 2, torsoTop + 8);
        context.rotate(0.9);
        context.fillStyle = '#c8d2dc';
        context.fillRect(0, -3, 58, 6);
        context.fillStyle = colours.trim;
        context.fillRect(-8, -5, 8, 10);
      }
      context.restore();
    }

    // Head.
    const headY = torsoTop - 12;
    context.fillStyle = colours.skin;
    context.beginPath();
    context.arc(4, headY, 17, 0, Math.PI * 2);
    context.fill();
    // Hair.
    context.fillStyle = colours.hair;
    context.beginPath();
    context.arc(2, headY - 5, 17, Math.PI * 0.95, Math.PI * 2.02);
    context.fill();
    if (fighter.def.id === 'kira') {
      // Headband with two tails streaming behind.
      context.fillStyle = colours.band;
      context.fillRect(-13, headY - 12, 34, 6);
      const wave = Math.sin((time || 0) * 0.12) * 3;
      context.beginPath();
      context.moveTo(-13, headY - 10);
      context.lineTo(-34, headY - 16 + wave);
      context.lineTo(-32, headY - 6 + wave);
      context.lineTo(-13, headY - 5);
      context.closePath();
      context.fill();
    } else {
      // BRAM's topknot.
      context.fillStyle = colours.hair;
      context.beginPath();
      context.arc(4, headY - 20, 7, 0, Math.PI * 2);
      context.fill();
    }
    // Eye.
    context.fillStyle = '#1d1226';
    context.fillRect(12, headY - 4, 4, 3);
    // Guard flash while blocking.
    if (pose === 'block') {
      context.strokeStyle = 'rgba(143, 208, 255, 0.8)';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(w / 2 + 26, torsoTop + 4, 34, -Math.PI / 2.4, Math.PI / 2.4);
      context.stroke();
    }
    context.restore();
  }

  // ---- HUD ---------------------------------------------------------------

  function drawHealthBar(x, y, width, health, alignRight, barColour, darkColour, name, title) {
    context.fillStyle = PALETTE.hudBack;
    roundRect(context, x, y, width, HUD.barHeight, 6);
    context.fill();
    const fillWidth = Math.max(0, (health / MAX_HEALTH) * (width - 4));
    const gradient = context.createLinearGradient(x, y, x, y + HUD.barHeight);
    gradient.addColorStop(0, barColour);
    gradient.addColorStop(1, darkColour);
    context.fillStyle = gradient;
    if (alignRight) {
      roundRect(context, x + width - 2 - fillWidth, y + 2, fillWidth, HUD.barHeight - 4, 4);
    } else {
      roundRect(context, x + 2, y + 2, fillWidth, HUD.barHeight - 4, 4);
    }
    context.fill();
    context.strokeStyle = PALETTE.hudFrame;
    context.lineWidth = 2;
    roundRect(context, x, y, width, HUD.barHeight, 6);
    context.stroke();
    text(name, alignRight ? x + width : x, y - 6, 22, PALETTE.text, alignRight ? 'right' : 'left', 'bold');
    text(title, alignRight ? x + width : x, y + HUD.barHeight + 18, 13, PALETTE.muted, alignRight ? 'right' : 'left');
  }

  function drawMeter(x, y, width, meter, alignRight) {
    context.fillStyle = PALETTE.meterBack;
    roundRect(context, x, y, width, HUD.meterHeight, 4);
    context.fill();
    const fillWidth = Math.max(0, (meter / MAX_METER) * (width - 2));
    context.fillStyle = PALETTE.meter;
    if (alignRight) {
      roundRect(context, x + width - 1 - fillWidth, y + 1, fillWidth, HUD.meterHeight - 2, 3);
    } else {
      roundRect(context, x + 1, y + 1, fillWidth, HUD.meterHeight - 2, 3);
    }
    context.fill();
    if (meter >= 25) {
      text('SPECIAL READY', alignRight ? x + width : x, y + HUD.meterHeight + 15, 12, PALETTE.meter, alignRight ? 'right' : 'left', 'bold');
    }
  }

  function drawPips(x, y, wins, alignRight) {
    for (let index = 0; index < 2; index += 1) {
      const px = alignRight ? x - index * 26 : x + index * 26;
      context.fillStyle = index < wins ? PALETTE.meter : 'rgba(255, 243, 224, 0.25)';
      context.beginPath();
      context.arc(px, y, 9, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = PALETTE.hudFrame;
      context.lineWidth = 2;
      context.stroke();
    }
  }

  function drawHud(match) {
    const [p1, p2] = match.fighters;
    const barY = HUD.top + 26;
    drawHealthBar(36, barY, HUD.barWidth, p1.health, false, PALETTE.kiraBar, PALETTE.kiraBarDark, 'KIRA', 'The Ember Blade');
    drawHealthBar(FIELD.width - 36 - HUD.barWidth, barY, HUD.barWidth, p2.health, true, PALETTE.bramBar, PALETTE.bramBarDark, 'BRAM', 'The Stone Fist');
    drawMeter(36, barY + HUD.barHeight + 24, 300, p1.meter, false);
    drawMeter(FIELD.width - 36 - 300, barY + HUD.barHeight + 24, 300, p2.meter, true);
    drawPips(36 + 330, barY + HUD.barHeight + 29, p1.roundsWon, false);
    drawPips(FIELD.width - 36 - 330, barY + HUD.barHeight + 29, p2.roundsWon, true);

    // Round timer in the middle.
    const cx = FIELD.width / 2;
    context.fillStyle = PALETTE.timerBack;
    context.beginPath();
    context.arc(cx, barY + 16, 34, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.hudFrame;
    context.lineWidth = 3;
    context.stroke();
    const seconds = timerSeconds(match);
    text(String(seconds), cx, barY + 26, 34, seconds <= 10 ? '#ff5a4a' : PALETTE.text, 'center', 'bold');
    text(`ROUND ${match.roundNum}`, cx, barY + 58, 14, PALETTE.muted, 'center', 'bold');
    if (match.cpuEnabled) {
      text('CPU: BRAM', cx, barY + 78, 13, PALETTE.muted, 'center');
    }
  }

  // ---- banners and panels -------------------------------------------------

  function drawBanner(match) {
    const banner = match.banner;
    if (!banner) return;
    const progress = 1 - Math.max(0, banner.t) / Math.max(1, banner.maxT);
    const scale = progress < 0.12 ? 0.7 + (progress / 0.12) * 0.3 : 1;
    const alpha = banner.t < 14 && match.phase !== PHASE_MATCH_END
      ? Math.max(0, banner.t / 14) : 1;
    context.save();
    context.globalAlpha = alpha;
    context.translate(FIELD.width / 2, 300);
    context.scale(scale, scale);
    outlinedText(banner.text, 0, 0, banner.text === 'K.O.!' ? 110 : 84, banner.text === 'K.O.!' ? PALETTE.ko : PALETTE.text, 'center', 'bold');
    if (banner.sub) {
      text(banner.sub, 0, 46, 24, PALETTE.text, 'center');
    }
    context.restore();
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 640;
    const height = 150 + lines.length * 34;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(16, 8, 18, 0.82)';
    roundRect(context, x, y, width, height, 14);
    context.fill();
    context.strokeStyle = accent || PALETTE.hudFrame;
    context.lineWidth = 3;
    roundRect(context, x, y, width, height, 14);
    context.stroke();
    outlinedText(title, FIELD.width / 2, y + 74, 52, PALETTE.text, 'center', 'bold');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 118 + index * 34, 20, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 30, 22, PALETTE.meter, 'center', 'bold');
  }

  function drawTitle(match) {
    outlinedText('EMBER CLASH', FIELD.width / 2, 150, 92, PALETTE.text, 'center', 'bold');
    text('A two-player fighting game on the Sunset Rooftop Dojo', FIELD.width / 2, 192, 24, PALETTE.muted, 'center');
    const lines = [
      'KIRA, the Ember Blade  —  A / D move · W jump · S block · F jab · G kick · V sweep · T uppercut · H special',
      'BRAM, the Stone Fist  —  ← / → move · ↑ jump · ↓ block · , jab · . kick · / sweep · Shift uppercut · \' special',
      'Hold away from your rival to block.  Specials cost 25 meter.  First to two rounds wins.',
      match.cpuEnabled ? 'CPU opponent: ON — press C to fight a friend instead' : 'CPU opponent: OFF — press C to let the computer play BRAM',
      'M mute · P pause',
    ];
    const panelY = 470;
    context.fillStyle = 'rgba(16, 8, 18, 0.78)';
    roundRect(context, 130, panelY - 36, FIELD.width - 260, 34 * lines.length + 84, 12);
    context.fill();
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, panelY + index * 34, 19, index === 3 ? PALETTE.meter : PALETTE.text, 'center');
    }
    const blink = Math.floor(match.time / 30) % 2 === 0;
    if (blink) text('PRESS ENTER OR CLICK TO START', FIELD.width / 2, 660, 26, PALETTE.meter, 'center', 'bold');
  }

  // ---- main draw -----------------------------------------------------------

  function draw(match, screen) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = match.shakeT > 0 ? (Math.random() - 0.5) * match.shakeMag * 2 : 0;
    const shakeY = match.shakeT > 0 ? (Math.random() - 0.5) * match.shakeMag * 2 : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);

    drawStage(context, match.time / 60);
    drawProjectiles(context, match.projectiles);
    for (const fighter of match.fighters) drawFighter(fighter, match.time);
    drawParticles(context, match.particles);

    if (screen === SCREEN_TITLE) {
      drawTitle(match);
      return;
    }
    drawHud(match);
    if (match.phase === PHASE_INTRO || match.phase === PHASE_FIGHT
      || match.phase === PHASE_ROUND_END || match.phase === PHASE_MATCH_END) {
      drawBanner(match);
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The rooftop waits. Take a breath.'], 'Press P to keep fighting');
    } else if (screen === SCREEN_OVER) {
      const winner = match.winner;
      drawPanel(
        winner ? `${winner.name} WINS THE MATCH` : 'MATCH OVER',
        winner ? [`${winner.name}, ${winner.title}, takes it ${winner.roundsWon} rounds to ${match.fighters.find((f) => f !== winner).roundsWon}.`] : [],
        'Press R to rematch — Enter for the title screen',
      );
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}

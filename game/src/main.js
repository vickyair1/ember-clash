// Ember Clash — entry point. One clear job: the game loop, the screens
// (title / fight / end), UI keys and the ?shot= staging hook.

import { VIEW_W, VIEW_H } from './config.js';
import { Match } from './match.js';
import { drawStage } from './stage.js';
import { drawFighter, drawHud, drawBanner, drawTitle } from './render.js';
import { readPlayer, consumePressed, installKeyboard, installMouse, P1_KEYS, P2_KEYS } from './input.js';
import { ensureAudio, toggleMute, sfx, isMuted } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const match = new Match();
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

// The shot driver (and any embed) reads the live game state from here.
window.__game = { match, shot: shotName };
window.__shotReady = false;

function draw() {
  ctx.save();
  const off = match.particles.shakeOffset();
  ctx.translate(off.x, off.y);
  drawStage(ctx, match.clock, true);
  // Projectiles under the fighters' fists, sparks above everything.
  for (const proj of match.projectiles) proj.draw(ctx);
  drawFighter(ctx, match.p1);
  drawFighter(ctx, match.p2);
  match.particles.draw(ctx);
  ctx.restore();

  if (match.phase === 'title') {
    drawTitle(ctx, match, match.cpuOn);
  } else {
    drawHud(ctx, match);
    if (match.banner && match.phase !== 'shot' &&
        (match.banner.until === Infinity || match.phaseFrame < match.banner.until)) {
      const total = match.banner.until === Infinity ? 1 : Math.min(1, match.phaseFrame / 12);
      drawBanner(ctx, match.banner.big, match.banner.sub, total);
    }
  }
  if (match.paused && match.phase !== 'title') {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff';
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
    ctx.font = '400 20px system-ui, sans-serif';
    ctx.fillText('P or Esc to resume', VIEW_W / 2, VIEW_H / 2 + 40);
  }
}

function step() {
  const in1 = readPlayer(P1_KEYS, match.p1.facing);
  const in2 = readPlayer(P2_KEYS, match.p2.facing);
  match.update(in1, in2);
  consumePressed();
}

// Fixed 60 Hz timestep; rendering follows every animation frame.
let acc = 0;
let last = performance.now();
function loop(now) {
  acc += Math.min(100, now - last);
  last = now;
  while (acc >= 1000 / 60) {
    step();
    acc -= 1000 / 60;
  }
  draw();
  requestAnimationFrame(loop);
}

function startFight() {
  ensureAudio();
  sfx.select();
  match.startMatch();
}

installKeyboard((code) => {
  ensureAudio();
  if (code === 'Enter' || code === 'Space') {
    if (match.phase === 'title') startFight();
    else if (match.phase === 'matchEnd') startFight();
  } else if (code === 'KeyC' && match.phase === 'title') {
    match.cpuOn = !match.cpuOn;
    sfx.select();
  } else if (code === 'KeyM') {
    match.muted = toggleMute();
  } else if ((code === 'KeyP' || code === 'Escape') && match.phase !== 'title') {
    match.paused = !match.paused;
  } else if (code === 'KeyR' && match.phase === 'matchEnd') {
    startFight();
  } else if (code === 'KeyT') {
    match.phase = 'title';
    match.banner = null;
    match.p1.resetRound(420, 1);
    match.p2.resetRound(860, -1);
  }
});

installMouse((mx, my) => {
  ensureAudio();
  if (match.phase === 'title') {
    // Click the CPU line toggles CPU; anywhere else starts the fight.
    const rect = canvas.getBoundingClientRect();
    const x = (mx - rect.left) * (VIEW_W / rect.width);
    const y = (my - rect.top) * (VIEW_H / rect.height);
    if (y > 480 && y < 510) { match.cpuOn = !match.cpuOn; sfx.select(); return; }
    startFight();
  } else if (match.phase === 'matchEnd') {
    startFight();
  }
});

// Staged screenshot mode: freeze the match in the requested moment.
if (shotName) {
  match.clock = 0;
  applyShot(match, shotName);
} else {
  // Title screen: both fighters idle on the stage behind the logo.
  match.p1.resetRound(420, 1);
  match.p2.resetRound(860, -1);
}

requestAnimationFrame(loop);

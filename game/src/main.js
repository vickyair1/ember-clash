// Boot and the one loop: input is read every step, the match advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between title, fight, paused
// and match-over screens.
//
// ?shot=cover|clash|special|ko (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady for a
// screenshot. window.__ember exposes the match for play-testing.

import { STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput, ACTION_CONFIRM, ACTION_CPU, ACTION_MUTE, ACTION_PAUSE, ACTION_REMATCH } from './input.js';
import {
  PHASE_MATCH_END,
  createMatch, startMatch, updateMatch,
} from './match.js';
import { createRenderer, SCREEN_FIGHT, SCREEN_OVER, SCREEN_PAUSED, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const match = createMatch(audio);
const renderer = createRenderer(canvas);

// Deterministic staging: the seed only steadies the ember drift.
let seedState = seed === 0 ? 1 : seed;
Math.random = (() => {
  const original = Math.random;
  if (!shot) return original;
  return () => {
    seedState = (seedState * 1664525 + 1013904223) >>> 0;
    return seedState / 4294967296;
  };
})();

/** The match, exposed so a play-test can read health, timer and phase. */
window.__ember = { match, audio };

function runShot(name) {
  const scene = stageShot(name, match);
  let painted = 0;
  function paint() {
    renderer.draw(match, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let cpuEnabled = false;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function beginMatch() {
    audio.unlock();
    audio.playSelect();
    startMatch(match, cpuEnabled);
    screen = SCREEN_FIGHT;
    announce(`Fight! KIRA against BRAM. ${cpuEnabled ? 'The computer plays BRAM.' : 'Two players.'}`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      audio.setMuted(!audio.muted);
      announce(audio.muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_CPU && screen === SCREEN_TITLE) {
      cpuEnabled = !cpuEnabled;
      announce(cpuEnabled ? 'CPU opponent on: the computer plays BRAM.' : 'CPU opponent off: two players.');
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE) beginMatch();
      else if (screen === SCREEN_OVER) beginMatch();
      else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_FIGHT;
        announce('Fighting.');
      }
    }
    if (actions & ACTION_REMATCH && screen === SCREEN_OVER) beginMatch();
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_FIGHT) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_FIGHT;
        announce('Fighting.');
      }
    }
    if (input.takeAnyKey()) audio.unlock();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_FIGHT) {
      while (accumulator >= STEP) {
        if (screen === SCREEN_TITLE) {
          updateMatch(match, input);
          input.endStep();
        } else {
          updateMatch(match, input);
          if (match.phase === PHASE_MATCH_END) screen = SCREEN_OVER;
        }
        accumulator -= STEP;
        if (screen !== SCREEN_TITLE && screen !== SCREEN_FIGHT) break;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(match, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_FIGHT) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ember Clash. Press Enter or click to start. C toggles the CPU opponent.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

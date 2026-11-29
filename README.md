# Ember Clash

[![Competition](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/vickyair1/ember-clash/rank.svg)](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/vickyair1/ember-clash/reward.svg)](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)

A complete two-player fighting game that plays offline in a desktop browser
from its own files. Two original fighters meet on the Sunset Rooftop Dojo:
**KIRA, the Ember Blade** — fast, light, red and orange — against **BRAM,
the Stone Fist** — heavy, slow, blue and grey.

Best of 3 rounds, 60 seconds a round. Five moves each: a quick jab, a longer
kick, a crouching sweep that knocks down, an anti-air uppercut that launches,
and a fireball special that costs 25 meter and can clash with the rival's
fireball in mid-air. Hold away from your opponent — or the block key — to
block; blocked hits deal small chip damage and cause blockstun. Hits freeze
the action briefly, push the victim back, and build meter for both fighters.

## How to play

| | KIRA (player 1) | BRAM (player 2) |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (or hold away) | ↓ (or hold away) |
| Jab | F | , |
| Kick | G | . |
| Sweep | V | / |
| Uppercut | T | Right Shift |
| Special (25 meter) | H | ' |

Enter or Space starts from the title screen or after a match ends. C toggles
the CPU opponent for player 2 on the title screen. M mutes. P or Escape
pauses. R rematches after a match ends.

## How to run it

No build step, no network: every file the page loads is under `game/`.

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` from any static file server. Sound effects are
synthesized in code with the Web Audio API — there are no audio files.

## Layout

- `game/index.html` — the page; loads `game/src/main.js`
- `game/src/` — twelve modules, one job each: `config.js` (tuning and moves),
  `fighter.js` (fighter state and physics), `match.js` (rounds, timer,
  banners, hit resolution), `render.js` (fighters, HUD and banners),
  `stage.js` (the rooftop dojo backdrop), `particles.js` (hit sparks and
  damage numbers), `projectiles.js` (fireballs and mid-air clashes),
  `cpu.js` (the CPU opponent), `input.js` (keyboard and mouse),
  `audio.js` (synthesized sound effects), `shots.js` (staged screenshots),
  `main.js` (the 60 Hz game loop)
- `main.ts` — the make.fun hand-in program (Node 22): copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json`
- `screenshots/` — four real renders of the game in a browser

## Bounty

Built for the make.fun bounty
[Make the best two-player fighting game](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200).

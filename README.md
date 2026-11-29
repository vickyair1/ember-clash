[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)
[![make.fun rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/vickyair1/ember-clash/rank.svg)](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)
[![make.fun reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/vickyair1/ember-clash/reward.svg)](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)

# Ember Clash — a two-player fighting game

**Bounty:** [Make the best two-player fighting game](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200) · $100 prize pool, top 50 share it.

KIRA, the Ember Blade, versus BRAM, the Stone Fist — a complete two-player
duel on the Sunset Rooftop Dojo. Best of three rounds, 60 seconds each, with
health bars, a special meter, rounds that end in a K.O. or on time, and a
winner screen with instant rematch.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit
http://localhost:8080). No network, no build step — static files only.

| | Player 1 — KIRA | Player 2 — BRAM |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block (hold back also blocks) | S | ↓ |
| Jab | F | , |
| Kick | G | . |
| Sweep (crouch + attack) | V | / |
| Uppercut (anti-air) | T | Right Shift |
| Special — Ember Wave / Stone Surge (25 meter) | H | ' |

Also: **Enter** start · **C** toggle CPU opponent for player 2 · **M** mute ·
**P** pause · **R** rematch · **T** title screen.

## The fight, in depth

- **Five moves with distinct reach and recovery:** a fast jab (4 dmg), a long
  kick (7 dmg), a crouching sweep that knocks down (6 dmg), a rising uppercut
  that launches jumpers (9 dmg), and a projectile special that costs 25 meter.
- **Meter** builds as you deal and take damage; a full bar means a special is
  ready. Fireballs clash mid-air and cancel each other.
- **Feel:** hitstop freezes the action on every landed hit, blockstun and chip
  damage on blocked hits, knockback, hit sparks, floating damage numbers,
  screen shake, dust on landing, and a slow K.O. moment.
- **Rounds:** best of three, 60-second timer, round pips under each health
  bar, "ROUND 1 / FIGHT! / K.O. / TIME UP" banners, and a winner pose.
- **CPU opponent:** press C on the title screen and player 2 is driven by an
  AI that approaches, strikes in range, blocks, jumps fireballs and spends its
  meter — so the game is playable solo too.
- **Sound:** every effect is synthesised live with WebAudio — hits, blocks,
  whooshes, fireballs, the round bell and the K.O. boom. No audio files.

## Structure

- `game/index.html` — the page, canvas only
- `game/src/config.js` — constants, fighter definitions, move data
- `game/src/fighter.js` — physics, move state machine, hit/block resolution
- `game/src/match.js` — rounds, timer, strike/projectile resolution, K.O.
- `game/src/render.js` — vector fighters, HUD, banners, title screen
- `game/src/stage.js` — the Sunset Rooftop Dojo backdrop
- `game/src/particles.js` — hit sparks, dust, damage numbers, screen shake
- `game/src/projectiles.js` — the Ember Wave / Stone Surge fireballs
- `game/src/ai.js` — the CPU opponent
- `game/src/input.js` — keyboard intents for both players
- `game/src/audio.js` — synthesised sound effects
- `game/src/shots.js` — deterministic `?shot=` staging for the screenshots
- `game/src/main.js` — game loop and screens
- `main.ts` — the make.fun entry program (copies `game/` + `screenshots/` to
  `/output`, writes `dossier.json`)
- `screenshots/` — 4 real renders of the game's own code: the cover (a kick
  landing), a close-range clash, the Ember Wave special, and the K.O.

## License

MIT — see `LICENSE`.

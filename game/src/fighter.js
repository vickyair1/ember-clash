// Fighter state and physics: one fighter's body, its state machine, movement,
// jumping, attacks and the timers that drive hitstun, blockstun, knockdown and
// launching. Hit resolution lives in match.js; this file only moves bodies and
// reports what an active attack is doing.

import {
  FIELD, GRAVITY, INPUT_BUFFER_FRAMES, KNOCKDOWN_FRAMES,
  WAKEUP_INVULN_FRAMES,
} from './config.js';

export const STATE_IDLE = 'idle';
export const STATE_WALK = 'walk';
export const STATE_JUMP = 'jump';
export const STATE_CROUCH = 'crouch';
export const STATE_ATTACK = 'attack';
export const STATE_HITSTUN = 'hitstun';
export const STATE_BLOCKSTUN = 'blockstun';
export const STATE_KNOCKDOWN = 'knockdown';
export const STATE_LAUNCHED = 'launched';
export const STATE_KO = 'ko';
export const STATE_WIN = 'win';

/** A fighter's body. `x` is the left edge, `y` is the feet (ground is FIELD.groundY). */
export function createFighter(def, index) {
  return {
    def,
    index,
    name: def.name,
    title: def.title,
    x: 0,
    y: FIELD.groundY,
    vx: 0,
    vy: 0,
    facing: index === 0 ? 1 : -1,
    onGround: true,
    health: def.health,
    meter: 0,
    roundsWon: 0,
    state: STATE_IDLE,
    stateT: 0,
    move: null,
    moveT: 0,
    moveHitDone: false,
    moveFired: false,
    blocking: false,
    invulnT: 0,
    bufferedMove: null,
    bufferedT: 0,
    walkPhase: 0,
    idlePhase: Math.random() * Math.PI * 2,
  };
}

/** Put a fighter back on its mark at the start of a round. */
export function resetFighter(fighter, x, facing) {
  fighter.x = x;
  fighter.y = FIELD.groundY;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = facing;
  fighter.onGround = true;
  fighter.health = fighter.def.health;
  fighter.meter = 0;
  fighter.state = STATE_IDLE;
  fighter.stateT = 0;
  fighter.move = null;
  fighter.moveT = 0;
  fighter.moveHitDone = false;
  fighter.moveFired = false;
  fighter.blocking = false;
  fighter.invulnT = 0;
  fighter.bufferedMove = null;
  fighter.bufferedT = 0;
}

/** The fighter's body box, in stage coordinates. */
export function fighterBodyBox(fighter) {
  const height = fighter.state === STATE_CROUCH || fighter.state === STATE_KNOCKDOWN
    ? fighter.def.crouchHeight
    : fighter.def.height;
  const y = fighter.state === STATE_KNOCKDOWN ? FIELD.groundY - 34 : fighter.y - height;
  return {
    x: fighter.x,
    y,
    width: fighter.def.width,
    height: fighter.state === STATE_KNOCKDOWN ? 34 : height,
  };
}

/**
 * The active attack's hit box, or null when no attack is in its active frames.
 * The box starts at the fighter's front edge and reaches `range` forward.
 */
export function fighterAttackBox(fighter) {
  if (fighter.state !== STATE_ATTACK || !fighter.move) return null;
  const move = fighter.move;
  if (fighter.moveT < move.startup || fighter.moveT >= move.startup + move.active) return null;
  const front = fighter.facing > 0 ? fighter.x + fighter.def.width : fighter.x;
  const boxX = fighter.facing > 0 ? front : front - move.range;
  const boxHeight = move.height;
  const boxY = move.low
    ? FIELD.groundY - boxHeight
    : fighter.y - Math.min(fighter.def.height, boxHeight + 46);
  return { x: boxX, y: boxY, width: move.range, height: boxHeight };
}

/** True when the fighter can start a new move right now. */
function canAct(fighter) {
  return fighter.onGround
    && (fighter.state === STATE_IDLE || fighter.state === STATE_WALK || fighter.state === STATE_CROUCH);
}

/** Begin a move. Returns true when it started. */
export function startMove(fighter, moveName, hooks) {
  const move = fighter.def.moves[moveName];
  if (!move) return false;
  if (moveName === 'special' && fighter.meter < 25) {
    if (hooks && hooks.onDenied) hooks.onDenied(fighter);
    return false;
  }
  fighter.state = STATE_ATTACK;
  fighter.stateT = 0;
  fighter.move = move;
  fighter.moveT = 0;
  fighter.moveHitDone = false;
  fighter.moveFired = false;
  fighter.vx = 0;
  if (hooks && hooks.onMoveStart) hooks.onMoveStart(fighter, move);
  return true;
}

/** Which move, if any, this frame's input asks for. */
function requestedMove(input) {
  if (input.special) return 'special';
  if (input.uppercut) return 'uppercut';
  if (input.sweep) return 'sweep';
  if (input.kick) return 'kick';
  if (input.jab) return 'jab';
  return null;
}

/**
 * Advance one fighter one frame. `input` is the unified snapshot
 * {left, right, jump, down, jab, kick, sweep, uppercut, special} where the
 * movement keys are held and the rest are pressed-this-frame edges.
 * `hooks` carries onJump, onMoveStart, onDenied, onSpecialFired, onLand.
 */
export function updateFighter(fighter, input, foe, hooks) {
  if (fighter.state === STATE_KO || fighter.state === STATE_WIN) {
    fighter.vx = 0;
    return;
  }
  if (fighter.invulnT > 0) fighter.invulnT -= 1;

  // Face the opponent whenever standing free on the ground.
  if (fighter.onGround && canAct(fighter)) {
    fighter.facing = foe.x + foe.def.width / 2 >= fighter.x + fighter.def.width / 2 ? 1 : -1;
  }

  // Blocking: the block key, or holding away from the opponent.
  const awayHeld = (fighter.facing > 0 && input.left) || (fighter.facing < 0 && input.right);
  fighter.blocking = fighter.onGround
    && (input.down || awayHeld)
    && (fighter.state === STATE_IDLE || fighter.state === STATE_WALK
      || fighter.state === STATE_CROUCH || fighter.state === STATE_BLOCKSTUN);

  // A buffered attack waits a few frames for an opening.
  const wanted = requestedMove(input);
  if (wanted && !canAct(fighter) && fighter.state !== STATE_ATTACK) {
    fighter.bufferedMove = wanted;
    fighter.bufferedT = INPUT_BUFFER_FRAMES;
  }
  if (fighter.bufferedT > 0) {
    fighter.bufferedT -= 1;
    if (canAct(fighter)) {
      const buffered = fighter.bufferedMove;
      fighter.bufferedMove = null;
      fighter.bufferedT = 0;
      startMove(fighter, buffered, hooks);
    }
  }

  switch (fighter.state) {
    case STATE_IDLE:
    case STATE_WALK:
    case STATE_CROUCH: {
      // Movement.
      let dir = 0;
      if (input.left) dir -= 1;
      if (input.right) dir += 1;
      // Holding away blocks instead of walking away.
      if (awayHeld && !input.down) dir = 0;
      fighter.vx = fighter.blocking ? 0 : dir * fighter.def.walkSpeed;
      if (fighter.vx !== 0) {
        fighter.state = STATE_WALK;
        fighter.walkPhase += 0.22;
      } else if (fighter.state !== STATE_CROUCH) {
        fighter.state = input.down ? STATE_CROUCH : STATE_IDLE;
      }
      if (input.down && fighter.state !== STATE_CROUCH) fighter.state = STATE_CROUCH;
      if (!input.down && fighter.state === STATE_CROUCH) fighter.state = STATE_IDLE;
      // Jump.
      if (input.jump && fighter.onGround) {
        fighter.vy = -fighter.def.jumpVel;
        fighter.onGround = false;
        fighter.state = STATE_JUMP;
        if (hooks && hooks.onJump) hooks.onJump(fighter);
      }
      // Attacks.
      if (wanted) startMove(fighter, wanted, hooks);
      break;
    }
    case STATE_JUMP: {
      // Air drift, weaker than the walk.
      let dir = 0;
      if (input.left) dir -= 1;
      if (input.right) dir += 1;
      fighter.vx = dir * fighter.def.walkSpeed * 0.7;
      break;
    }
    case STATE_ATTACK: {
      fighter.moveT += 1;
      const move = fighter.move;
      // The special fires its projectile at the end of startup.
      if (move.kind === 'special' && !fighter.moveFired && fighter.moveT >= move.startup) {
        fighter.moveFired = true;
        fighter.meter = Math.max(0, fighter.meter - 25);
        if (hooks && hooks.onSpecialFired) hooks.onSpecialFired(fighter);
      }
      // A sweep slides its fighter forward a little; an uppercut rises.
      if (move.kind === 'sweep' && fighter.moveT <= move.startup + move.active) {
        fighter.vx = fighter.facing * 2.2;
      } else if (move.kind === 'uppercut' && fighter.moveT <= move.startup + 2) {
        fighter.vx = fighter.facing * 1.2;
      } else {
        fighter.vx = 0;
      }
      if (fighter.moveT >= move.startup + move.active + move.recovery) {
        fighter.state = STATE_IDLE;
        fighter.stateT = 0;
        fighter.move = null;
      }
      break;
    }
    case STATE_HITSTUN:
    case STATE_BLOCKSTUN: {
      fighter.stateT -= 1;
      if (fighter.stateT <= 0) {
        fighter.state = STATE_IDLE;
        fighter.vx = 0;
      }
      break;
    }
    case STATE_LAUNCHED: {
      // Nothing to do: gravity and the landing below handle it.
      break;
    }
    case STATE_KNOCKDOWN: {
      fighter.stateT -= 1;
      fighter.vx *= 0.86;
      if (fighter.stateT <= 0) {
        fighter.state = STATE_IDLE;
        fighter.invulnT = WAKEUP_INVULN_FRAMES;
        fighter.vx = 0;
      }
      break;
    }
    default:
      break;
  }

  // Physics: gravity, then integrate and clamp to the stage.
  if (!fighter.onGround) {
    fighter.vy += GRAVITY;
    fighter.y += fighter.vy;
    if (fighter.y >= FIELD.groundY) {
      fighter.y = FIELD.groundY;
      fighter.vy = 0;
      fighter.onGround = true;
      if (fighter.state === STATE_LAUNCHED) {
        fighter.state = STATE_KNOCKDOWN;
        fighter.stateT = KNOCKDOWN_FRAMES;
        if (hooks && hooks.onLand) hooks.onLand(fighter);
      } else if (fighter.state === STATE_JUMP) {
        fighter.state = STATE_IDLE;
        if (hooks && hooks.onLand) hooks.onLand(fighter);
      }
    }
  }
  fighter.x += fighter.vx;
  if (fighter.x < 24) fighter.x = 24;
  if (fighter.x > FIELD.width - 24 - fighter.def.width) fighter.x = FIELD.width - 24 - fighter.def.width;
  fighter.idlePhase += 0.05;
}

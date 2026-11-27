// The turkey: run, jump, dash and hide. Physics live here; the world decides
// what the turkey hits. Hiding only works tucked behind a hay bale, which the
// world reports through `cover`; while hidden the turkey is still, silent, and
// the farmer loses the trail.
import { FIELD, TURKEY } from './tuning.js';

export function createTurkey() {
  return {
    x: TURKEY.x,
    y: FIELD.groundY - TURKEY.height,
    width: TURKEY.width,
    height: TURKEY.height,
    vy: 0,
    onGround: true,
    airJumps: 1,
    hiding: false,
    hideLeft: 0,
    dashLeft: 0,
    dashCooldownLeft: 0,
    stumbleLeft: 0,
    invulnerableLeft: 0,
    runPhase: 0,
    facing: 1,
  };
}

export function resetTurkey(turkey) {
  const fresh = createTurkey();
  Object.assign(turkey, fresh);
}

export function updateTurkey(turkey, dt, input, cover) {
  turkey.invulnerableLeft = Math.max(0, turkey.invulnerableLeft - dt);
  turkey.dashCooldownLeft = Math.max(0, turkey.dashCooldownLeft - dt);
  turkey.stumbleLeft = Math.max(0, turkey.stumbleLeft - dt);

  if (turkey.hiding) {
    turkey.hideLeft -= dt;
    if (turkey.hideLeft <= 0 || !cover) {
      turkey.hiding = false;
      turkey.hideLeft = 0;
    }
    return { jumped: false, dashed: false, hid: false };
  }

  const result = { jumped: false, dashed: false, hid: false };
  const actions = input.actions;
  const speed = turkey.stumbleLeft > 0 ? TURKEY.runSpeed * 0.45 : TURKEY.runSpeed;

  // One jump from the ground, one more in the air: a double jump clears the
  // close pairs of fences the farm throws at a running turkey.
  if ((actions.jump || input.mouseJump) && (turkey.onGround || turkey.airJumps > 0)) {
    if (turkey.onGround) {
      turkey.vy = TURKEY.jumpVelocity;
      turkey.airJumps = 1;
    } else {
      turkey.vy = TURKEY.jumpVelocity * 0.92;
      turkey.airJumps -= 1;
    }
    turkey.onGround = false;
    result.jumped = true;
  }
  if ((actions.dash) && turkey.dashCooldownLeft <= 0 && turkey.dashLeft <= 0) {
    turkey.dashLeft = TURKEY.dashSeconds;
    turkey.dashCooldownLeft = TURKEY.dashCooldown;
    result.dashed = true;
  }
  if ((actions.hide || input.mouseHide) && turkey.onGround && cover) {
    turkey.hiding = true;
    turkey.hideLeft = TURKEY.hideSeconds;
    result.hid = true;
    return result;
  }

  // The turkey always runs right; left/right nudges shift its lane position.
  const nudge = input.nudge * 150;
  const dashBoost = turkey.dashLeft > 0 ? TURKEY.dashSpeed - TURKEY.runSpeed : 0;
  turkey.dashLeft = Math.max(0, turkey.dashLeft - dt);
  turkey.x += (nudge + dashBoost * 0.4) * dt;
  turkey.x = Math.max(60, Math.min(FIELD.width - 320, turkey.x));
  turkey.runPhase += dt * (speed / 28 + dashBoost / 60);

  turkey.vy += TURKEY.gravity * dt;
  turkey.y += turkey.vy * dt;
  const floor = FIELD.groundY - turkey.height;
  if (turkey.y >= floor) {
    turkey.y = floor;
    turkey.vy = 0;
    turkey.onGround = true;
    turkey.airJumps = 1;
  } else {
    turkey.onGround = false;
  }
  void speed;
  return result;
}

export function stumbleTurkey(turkey) {
  turkey.stumbleLeft = TURKEY.stumbleSeconds;
  turkey.invulnerableLeft = TURKEY.invulnerableSeconds;
}

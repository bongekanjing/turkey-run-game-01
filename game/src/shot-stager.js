// Screenshot staging behind ?shot=start|play|end. Each scene runs the real
// escape rules forward from a fresh world with a fixed seed, steered by a small
// autopilot (jump when an obstacle is close and low, hide when the farmer is
// near and a hay bale is at hand, dash when the farmer corners), so the frame
// is what a real run looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './tuning.js';
import { resetEscapeWorld, stepEscapeWorld } from './escape-world.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './painter.js';

const START_SECONDS = 2.5;
const PLAY_SECONDS = 30;
const END_SECONDS = 70;
const LOOKAHEAD = 260;

function autopilotInput(world) {
  const turkey = world.turkey;
  let jump = false;
  let hide = false;
  let dash = false;
  let nudge = 0;
  const ahead = world.pool.items
    .filter((item) => item.kind !== 'corn' && item.x > turkey.x && item.x - turkey.x < LOOKAHEAD + 60)
    .sort((a, b) => a.x - b.x)[0];
  if (ahead) {
    const gap = ahead.x - (turkey.x + turkey.width);
    if (ahead.kind === 'hay' && gap < 30 && gap > -20 && world.farmer.gap < 150) hide = true;
    // Jump early from the ground (earlier still for a rolling pumpkin, which
    // closes the gap faster); spend the air jump only while falling toward
    // an obstacle, so it is saved for a second fence right behind the first.
    const trigger = ahead.kind === 'pumpkin' ? 220 : 170;
    if (ahead.kind !== 'knife' && ((turkey.onGround && gap < trigger) || (!turkey.onGround && turkey.vy > 100 && turkey.airJumps > 0 && gap < 110))) jump = true;
    if (ahead.kind === 'knife' && Math.abs(ahead.x - turkey.x) < 70) nudge = ahead.x > turkey.x ? -1 : 1;
  }
  if (world.farmer.gap < 90 && turkey.dashCooldownLeft <= 0) dash = true;
  return { actions: { jump, hide, dash }, nudge, mouseJump: false, mouseHide: false };
}

function simulate(world, seconds, pilot) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.outcome) break;
    const input = pilot ? autopilotInput(world) : { actions: {}, nudge: 0, mouseJump: false, mouseHide: false };
    stepEscapeWorld(world, input, STEP);
  }
}

// Returns { screen } for the requested shot, after staging the world.
export function stageShot(name, world) {
  resetEscapeWorld(world, 7);
  if (name === 'start') {
    simulate(world, START_SECONDS, false);
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    simulate(world, PLAY_SECONDS, true);
    return { screen: SCREEN_PLAY };
  }
  // end: run a long, reckless game — the autopilot looks only a short way
  // ahead here, so the farmer or an oven catches Gobble, as a hurried
  // player is caught. If he somehow survives, stage an escape instead.
  simulate(world, END_SECONDS, true);
  if (!world.outcome) {
    // Force a caught ending honestly: let the farmer close in on a stumble.
    world.turkey.stumbleLeft = 3;
    for (let i = 0; i < 600 && !world.outcome; i += 1) {
      stepEscapeWorld(world, { actions: {}, nudge: 0, mouseJump: false, mouseHide: false }, STEP);
    }
  }
  return { screen: SCREEN_END };
}

export { FIELD };

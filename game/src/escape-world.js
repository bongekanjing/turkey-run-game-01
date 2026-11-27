// The escape world: one state object tying the turkey, the farmer, the
// obstacles and the score together. A run ends CAUGHT (the farmer closes the
// gap or the turkey runs out of lives) or ESCAPED (the turkey reaches the
// kitchen door at ESCAPE_METRES and slips out into the woods). Distance is the
// score's backbone; corn, clean dodges and escapes add to it.
import { ESCAPE_METRES, FIELD, LIVES, METRES_PER_PIXEL, STEP, TURKEY, ZONES } from './tuning.js';
import { createSeededRandom } from './seeded-random.js';
import { createTurkey, resetTurkey, stumbleTurkey, updateTurkey } from './turkey.js';
import { createFarmer, resetFarmer, updateFarmer } from './farmer.js';
import { createObstaclePool, collideObstacles, hayCoverAt, spawnAhead, updateObstacles } from './obstacles.js';

export const RUN_CAUGHT = 'caught';
export const RUN_ESCAPED = 'escaped';

export function createEscapeWorld(seed) {
  const random = createSeededRandom(seed);
  const world = {
    random,
    turkey: createTurkey(),
    farmer: createFarmer(),
    pool: createObstaclePool(),
    distanceMetres: 0,
    score: 0,
    lives: LIVES,
    time: 0,
    cornCollected: 0,
    dodged: 0,
    hides: 0,
    outcome: null,
    outcomeReason: '',
    zone: ZONES[0],
    best: 0,
    bestDistance: 0,
  };
  return world;
}

export function resetEscapeWorld(world, seed) {
  const fresh = createEscapeWorld(seed);
  world.random = fresh.random;
  resetTurkey(world.turkey);
  resetFarmer(world.farmer);
  world.pool = fresh.pool;
  world.distanceMetres = 0;
  world.score = 0;
  world.lives = LIVES;
  world.time = 0;
  world.cornCollected = 0;
  world.dodged = 0;
  world.hides = 0;
  world.outcome = null;
  world.outcomeReason = '';
  world.zone = ZONES[0];
}

export function zoneFor(distanceMetres) {
  for (const zone of ZONES) {
    if (distanceMetres < zone.until) return zone;
  }
  return ZONES[ZONES.length - 1];
}

export function scrollSpeedOf(world) {
  const turkey = world.turkey;
  if (turkey.hiding) return 0;
  let speed = TURKEY.runSpeed;
  if (turkey.stumbleLeft > 0) speed *= 0.45;
  if (turkey.dashLeft > 0) speed = TURKEY.dashSpeed;
  // The kitchen is a sprint: everything moves a touch faster there.
  if (world.distanceMetres >= 850) speed *= 1.12;
  return speed;
}

// Advance the run one fixed step. `input` is { actions, nudge, mouseJump,
// mouseHide } as built by boot.js. Returns an event string or ''.
export function stepEscapeWorld(world, input, dt = STEP) {
  if (world.outcome) return '';
  world.time += dt;
  const scroll = scrollSpeedOf(world);
  const cover = hayCoverAt(world.pool, world.turkey);
  const moved = updateTurkey(world.turkey, dt, input, cover);
  if (moved.hid) world.hides += 1;

  const gained = scroll * METRES_PER_PIXEL * dt;
  world.distanceMetres += gained;
  world.score += gained;
  world.zone = zoneFor(world.distanceMetres);

  spawnAhead(world.pool, world.distanceMetres, world.random);
  updateObstacles(world.pool, scroll, dt, world.distanceMetres, world.turkey, world.random);

  const caughtByFarmer = updateFarmer(world.farmer, world.turkey, scroll, dt);
  if (caughtByFarmer) {
    return endRun(world, RUN_CAUGHT, 'The farmer grabbed Gobble by the tail feathers!');
  }

  const { hit, corn, passed } = collideObstacles(world.pool, world.turkey);
  if (corn > 0) {
    world.cornCollected += corn;
    world.score += corn * 25;
  }
  if (passed > 0) {
    world.dodged += passed;
    world.score += passed * 10;
  }
  if (hit) {
    world.lives -= 1;
    stumbleTurkey(world.turkey);
    // Shove the obstacle past so one hit cannot cost two lives.
    hit.x = world.turkey.x - 140;
    if (world.lives <= 0) {
      return endRun(world, RUN_CAUGHT, `A ${hit.kind === 'oven' ? 'roaring oven' : hit.kind === 'knife' ? 'carving knife' : hit.kind} finished the chase.`);
    }
    return 'hit';
  }
  if (world.distanceMetres >= ESCAPE_METRES) {
    world.score += 500;
    return endRun(world, RUN_ESCAPED, 'Gobble burst through the kitchen door and vanished into the woods!');
  }
  if (moved.jumped) return 'jump';
  if (moved.dashed) return 'dash';
  if (moved.hid) return 'hide';
  return '';
}

function endRun(world, outcome, reason) {
  world.outcome = outcome;
  world.outcomeReason = reason;
  world.score = Math.floor(world.score);
  if (world.score > world.best) world.best = world.score;
  if (world.distanceMetres > world.bestDistance) world.bestDistance = Math.floor(world.distanceMetres);
  return outcome === RUN_ESCAPED ? 'escaped' : 'caught';
}

export function worldSummary(world) {
  return {
    score: Math.floor(world.score),
    distance: Math.floor(world.distanceMetres),
    lives: world.lives,
    corn: world.cornCollected,
    dodged: world.dodged,
    hides: world.hides,
    zone: world.zone.name,
    outcome: world.outcome,
    best: world.best,
    bestDistance: world.bestDistance,
  };
}

export { FIELD };

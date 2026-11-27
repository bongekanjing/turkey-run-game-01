// Obstacles and corn: what spawns, how it moves, what it does when it meets
// the turkey. Kinds: fence (jump it), hay bale (jump it — or hide behind it),
// pumpkin (rolls at the turkey, jump or dash through), oven (kitchen only,
// jump it — touching it burns), knife (falls from the sky in the kitchen,
// dodge it). Corn is worth points and pulls the turkey toward a clean line.
import { CORN, FIELD, OBSTACLE } from './tuning.js';

export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_CORN = 'corn';

export function createObstaclePool() {
  return { items: [], nextSpawnMetres: OBSTACLE.firstSpawnMetres, knifeTimer: 2.5 };
}

function zoneKinds(distanceMetres, random) {
  if (distanceMetres < 400) return [KIND_FENCE, KIND_HAY, KIND_PUMPKIN];
  if (distanceMetres < 850) return [KIND_FENCE, KIND_HAY, KIND_PUMPKIN, KIND_FENCE];
  return [KIND_OVEN, KIND_FENCE, KIND_HAY, KIND_PUMPKIN];
}

function makeObstacle(kind, x, random) {
  const base = { kind, x, passed: false, bob: random.next() * Math.PI * 2, vx: 0, vy: 0 };
  if (kind === KIND_FENCE) return { ...base, width: OBSTACLE.fenceWidth, height: OBSTACLE.fenceHeight, y: FIELD.groundY - OBSTACLE.fenceHeight };
  if (kind === KIND_HAY) return { ...base, width: OBSTACLE.hayWidth, height: OBSTACLE.hayHeight, y: FIELD.groundY - OBSTACLE.hayHeight };
  if (kind === KIND_PUMPKIN) return { ...base, width: OBSTACLE.pumpkinRadius * 2, height: OBSTACLE.pumpkinRadius * 2, y: FIELD.groundY - OBSTACLE.pumpkinRadius * 2, vx: -90 };
  if (kind === KIND_OVEN) return { ...base, width: OBSTACLE.ovenWidth, height: OBSTACLE.ovenHeight, y: FIELD.groundY - OBSTACLE.ovenHeight };
  if (kind === KIND_KNIFE) return { ...base, width: OBSTACLE.knifeWidth, height: OBSTACLE.knifeHeight, y: -OBSTACLE.knifeHeight, vy: OBSTACLE.knifeFallSpeed };
  return base;
}

function makeCorn(x, y) {
  return { kind: KIND_CORN, x, y, width: CORN.size, height: CORN.size, passed: false, bob: 0, vx: 0, vy: 0, taken: false };
}

export function spawnAhead(pool, distanceMetres, random) {
  while (distanceMetres >= pool.nextSpawnMetres) {
    const kinds = zoneKinds(distanceMetres, random);
    const kind = random.pick(kinds);
    const x = FIELD.width + random.range(40, 180);
    pool.items.push(makeObstacle(kind, x, random));
    // A corn trail arcs over low obstacles and sits behind tall ones.
    const cornY = kind === KIND_OVEN || kind === KIND_FENCE
      ? FIELD.groundY - 170
      : FIELD.groundY - 90;
    for (let i = 0; i < 3; i += 1) {
      pool.items.push(makeCorn(x + 30 + i * 34, cornY + (i === 1 ? -26 : 0)));
    }
    // Room to land between obstacles: at 15 m/s a 16-30 m gap is 350-660 px,
    // more than one jump's travel, so a run of jumps never overlaps.
    pool.nextSpawnMetres += random.range(16, 30);
  }
}

export function updateObstacles(pool, scrollSpeed, dt, distanceMetres, turkey, random) {
  // Kitchen knives fall from above on their own timer, aimed near the turkey.
  if (distanceMetres >= 850) {
    pool.knifeTimer -= dt;
    if (pool.knifeTimer <= 0) {
      pool.knifeTimer = Math.max(1.1, 2.6 - (distanceMetres - 850) / 400);
      const knife = makeObstacle(KIND_KNIFE, turkey.x + random.range(-40, 160), random);
      pool.items.push(knife);
    }
  }
  for (const item of pool.items) {
    item.x -= (scrollSpeed + (item.vx || 0) * -1 * 0) * dt;
    if (item.kind === KIND_PUMPKIN) item.x += item.vx * dt;
    if (item.kind === KIND_KNIFE) item.y += item.vy * dt;
    if (item.kind === KIND_CORN) item.bob += dt * 4;
    if (item.kind === KIND_PUMPKIN) item.bob += dt * 6;
  }
  pool.items = pool.items.filter((item) => item.x > -160 && item.y < FIELD.groundY + 120 && !item.taken);
}

export function hayCoverAt(pool, turkey) {
  for (const item of pool.items) {
    if (item.kind !== KIND_HAY) continue;
    if (Math.abs((item.x + item.width / 2) - (turkey.x + turkey.width / 2)) < item.width) return item;
  }
  return null;
}

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

// Returns { hit, corn, passed } for this step. A hit costs a life; corn scores.
export function collideObstacles(pool, turkey) {
  let hit = null;
  let corn = 0;
  let passed = 0;
  const shrink = { x: turkey.x + 10, y: turkey.y + 8, width: turkey.width - 20, height: turkey.height - 10 };
  for (const item of pool.items) {
    if (item.kind === KIND_CORN) {
      if (!item.taken) {
        const dx = (item.x + item.width / 2) - (turkey.x + turkey.width / 2);
        const dy = (item.y + item.height / 2) - (turkey.y + turkey.height / 2);
        if (Math.abs(dx) < CORN.magnetRadius && Math.abs(dy) < 70) {
          item.taken = true;
          corn += 1;
        }
      }
      continue;
    }
    if (item.kind === KIND_KNIFE) {
      if (item.y + item.height >= FIELD.groundY - 4) {
        item.y = FIELD.groundY + 200; // stuck in the dirt, harmless now
      }
    }
    if (!item.passed && item.x + item.width < turkey.x) {
      item.passed = true;
      passed += 1;
    }
    if (turkey.invulnerableLeft > 0) continue;
    if (item.kind === KIND_HAY && turkey.hiding) continue;
    if (overlaps(shrink, item)) {
      hit = item;
      break;
    }
  }
  return { hit, corn, passed };
}

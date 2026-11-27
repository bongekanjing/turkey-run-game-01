// The farmer: three moods. CHASE — he runs after the turkey and gains ground
// whenever it stumbles. SEARCH — when the turkey hides behind hay he stops,
// scratches his head and scans the yard, giving the turkey a breather. CORNER —
// when he gets close he sprints, and the screen flashes a warning. The farmer
// never teleports: his gap is a distance the player can read and manage.
import { FARMER, FIELD } from './tuning.js';

export const FARMER_CHASE = 'chase';
export const FARMER_SEARCH = 'search';
export const FARMER_CORNER = 'corner';

export function createFarmer() {
  return {
    gap: FARMER.startGap,
    mood: FARMER_CHASE,
    searchLeft: 0,
    stride: 0,
    spottedFlash: 0,
    armSwing: 0,
  };
}

export function resetFarmer(farmer) {
  Object.assign(farmer, createFarmer());
}

// `turkey` carries stumble/hiding state; `scrollSpeed` is how fast the world
// moves past the turkey. Returns true when the farmer closes the gap and
// catches the turkey.
export function updateFarmer(farmer, turkey, scrollSpeed, dt) {
  farmer.spottedFlash = Math.max(0, farmer.spottedFlash - dt);
  farmer.armSwing += dt * 9;

  if (turkey.hiding) {
    if (farmer.mood !== FARMER_SEARCH) {
      farmer.mood = FARMER_SEARCH;
      farmer.searchLeft = FARMER.searchSeconds;
      farmer.spottedFlash = 0.9;
    }
    farmer.searchLeft -= dt;
    farmer.stride += dt * 2;
    if (farmer.searchLeft <= 0) {
      farmer.mood = FARMER_CHASE;
      // Searching costs him ground: the turkey slipped away while he looked.
      farmer.gap = Math.min(farmer.gap + 70, 320);
    }
    return false;
  }

  const stumbling = turkey.stumbleLeft > 0;
  const close = farmer.gap < 120;
  farmer.mood = close ? FARMER_CORNER : FARMER_CHASE;
  const farmerSpeed = farmer.mood === FARMER_CORNER
    ? FARMER.cornerSpeed
    : FARMER.baseSpeed + (stumbling ? 120 : 0);
  // The turkey outruns him at full speed; stumbling or idling lets him close in.
  const closing = farmerSpeed - scrollSpeed * 0.92;
  farmer.gap -= closing * dt;
  farmer.gap = Math.max(0, Math.min(320, farmer.gap));
  farmer.stride += dt * (farmerSpeed / 30);
  if (close && farmer.spottedFlash <= 0) farmer.spottedFlash = 0.4;
  return farmer.gap <= FARMER.catchGap;
}

export function farmerScreenX(turkey) {
  return turkey.x - 0; // farmer is drawn from the gap, relative to the turkey
}

export function farmerDrawX(farmer, turkey) {
  return turkey.x - farmer.gap - FARMER.width;
}

export function farmerY() {
  return FIELD.groundY - FARMER.height;
}

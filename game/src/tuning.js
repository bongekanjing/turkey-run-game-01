// Gobble's Great Escape — tuning: every number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the painter scales it to the
// window, so no rule below depends on the screen size. The turkey runs from the
// farmyard (0 m) through the barn to the kitchen, and escapes at ESCAPE_METRES.
export const FIELD = { width: 1280, height: 720, groundY: 620 };

export const STEP = 1 / 60;

export const TURKEY = {
  x: 300,
  width: 64,
  height: 58,
  runSpeed: 340,
  jumpVelocity: -1000,
  gravity: 2400,
  dashSpeed: 620,
  dashSeconds: 0.22,
  dashCooldown: 1.4,
  hideSeconds: 2.2,
  stumbleSeconds: 0.55,
  invulnerableSeconds: 1.6,
};

export const FARMER = {
  width: 62,
  height: 96,
  baseSpeed: 250,
  cornerSpeed: 430,
  searchSeconds: 1.6,
  // How far behind the turkey the farmer starts, in pixels.
  startGap: 210,
  // The farmer catches the turkey when the gap closes to this many pixels.
  catchGap: 46,
};

export const LIVES = 3;
export const ESCAPE_METRES = 1200;
export const METRES_PER_PIXEL = 0.045;

export const ZONES = [
  { name: 'FARMYARD', until: 400, sky: '#f7c873', ground: '#8a6a3b', grass: '#7fae4e' },
  { name: 'BARN', until: 850, sky: '#e8a35c', ground: '#6e4a2f', grass: '#9c7a45' },
  { name: 'KITCHEN', until: Infinity, sky: '#d97b4f', ground: '#7a3b2e', grass: '#b06a3f' },
];

export const OBSTACLE = {
  fenceWidth: 46,
  fenceHeight: 62,
  hayWidth: 84,
  hayHeight: 66,
  pumpkinRadius: 26,
  ovenWidth: 110,
  ovenHeight: 96,
  knifeWidth: 18,
  knifeHeight: 64,
  knifeFallSpeed: 620,
  firstSpawnMetres: 60,
};

export const CORN = { size: 26, points: 25, magnetRadius: 90 };

export const PALETTE = {
  turkeyBody: '#8a5230',
  turkeyWing: '#6e3f22',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c94f2e'],
  turkeyHead: '#e8e0d0',
  turkeyWattle: '#e5534b',
  turkeyBeak: '#f2a93b',
  farmerShirt: '#4a6fa5',
  farmerOveralls: '#3b4a6b',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9b23c',
  panel: '#2b2118',
  panelEdge: '#f2a93b',
  text: '#fff6e0',
  muted: '#d8c49a',
  danger: '#e5534b',
  safe: '#7fbf5a',
  hudBg: 'rgba(43,33,24,0.82)',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export const BEST_KEY = 'gobbles-great-escape.best';
export const BEST_DISTANCE_KEY = 'gobbles-great-escape.best-distance';

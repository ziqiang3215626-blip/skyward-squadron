// Skyward Squadron — chase-view flight combat. Three waves of raiders, a
// dreadnought airship finale, weapon upgrades, combos, radar and a full
// instrument HUD. Pseudo-3D: everything approaches from the horizon.

export const FIELD = { w: 1280, h: 720 };
export const HORIZON_Y = 318;
export const FOCAL = 560;
export const SPAWN_Z = 135;
export const PASS_Z = 7;
export const BOUNDS = { x: 62, yMin: -26, yMax: 42 };

export const WAVES = [
  { name: 'WAVE 1 · SCOUTS', raiders: 8, aceEvery: 0 },
  { name: 'WAVE 2 · RAIDERS', raiders: 11, aceEvery: 4 },
  { name: 'WAVE 3 · DREADNOUGHT', raiders: 6, aceEvery: 3 },
];
export const BOSS_HP = 90;
export const MAX_HULL = 100;

export const PALETTE = {
  ink: '#263238',
  parchment: '#fff8e7',
  gold: '#e9b44c',
  goldDark: '#c98f2d',
  red: '#d62828',
  hudBg: 'rgba(24, 42, 58, 0.74)',
  hudLine: 'rgba(255, 209, 102, 0.85)',
};

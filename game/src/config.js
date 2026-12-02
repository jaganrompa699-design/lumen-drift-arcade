// LUMEN DRIFT — configuration: field size, palette, tuning knobs.
// Every number the game balances on lives here, so a balance pass touches one file.
export const FIELD = {
  width: 1280,
  height: 720,
  topHud: 64,
  bottomMargin: 24,
};

export const PALETTE = {
  backgroundTop: '#0b1026',
  backgroundBottom: '#1a0b2e',
  starDim: '#8fa3c8',
  starBright: '#e8f1ff',
  player: '#ffd23f',
  playerGlow: '#ff9d00',
  bullet: '#ffe45e',
  orb: '#7dffd4',
  orbCore: '#eafff6',
  drifter: '#ff4d6d',
  weaver: '#4dc9ff',
  diver: '#ff9f1c',
  ember: '#ff3d00',
  shard: '#ff6b35',
  elite: '#c77dff',
  hudText: '#f2f5ff',
  hudDim: '#9aa7c7',
  danger: '#ff5470',
  good: '#7dffd4',
  panel: 'rgba(10, 14, 34, 0.82)',
  panelEdge: '#3d4d7a',
};

export const PLAYER = {
  radius: 15,
  speed: 430,
  fireInterval: 0.15,
  bulletSpeed: 660,
  bulletRadius: 4,
  startLives: 3,
  invulnerableSeconds: 2.0,
  spreadSeconds: 12,
  shieldSeconds: 20,
};

export const ENEMY = {
  drifter: { hp: 1, speed: 95, radius: 17, score: 50, orbChance: 0.55 },
  weaver: { hp: 1, speed: 120, radius: 15, score: 80, orbChance: 0.65 },
  diver: { hp: 2, speed: 70, radius: 16, score: 120, orbChance: 0.7 },
  ember: { hp: 2, speed: 80, radius: 19, score: 150, orbChance: 0.8 },
  shard: { hp: 1, speed: 210, radius: 9, score: 40, orbChance: 0.25 },
  elite: { hp: 3, speed: 70, radius: 21, score: 300, orbChance: 1.0 },
};

export const ORB = {
  radius: 11,
  fallSpeed: 90,
  drift: 26,
  baseScore: 25,
  chainCap: 8,
  grazeRadius: 30,
  grazeScore: 10,
};

export const POWERUP = {
  radius: 13,
  fallSpeed: 70,
  kinds: ['spread', 'shield', 'life'],
  lifeEveryWaves: 4,
};

export const WAVE = {
  baseCount: 8,
  perWave: 4,
  spawnIntervalStart: 0.9,
  spawnIntervalMin: 0.34,
  speedScalePerWave: 0.09,
  clearBonusPerWave: 100,
  breatherSeconds: 2.2,
};

export const STEP = 1 / 60;

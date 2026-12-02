// TIDE CLAW — tide-pool defender: every number the game runs on.
// One file, one job: the tuning table. Nothing here touches the DOM.

export const VIEW = { w: 1280, h: 720 };
export const FLOOR_Y = 648; // sand line the crab walks on
export const POOLS = [
  { x: 250, y: 600, r: 74 },
  { x: 640, y: 612, r: 86 },
  { x: 1030, y: 600, r: 74 },
];

// Warm beach palette: sand + teal water + coral crab + gold pearls.
export const PALETTE = {
  skyTop: '#f7c873',
  skyMid: '#e89a6a',
  seaDeep: '#0e5a6b',
  sea: '#1b7f8e',
  seaLight: '#3aa7a3',
  sand: '#e8c87a',
  sandDark: '#d9a85c',
  sandLight: '#f4dc9e',
  crab: '#e8483f',
  crabDark: '#b32d26',
  crabLight: '#ff7a5c',
  claw: '#ffd9a0',
  gull: '#fbf7ef',
  gullDark: '#c9c2b4',
  beak: '#f5a623',
  jelly: '#e8a7d8',
  jellyCore: '#c86bb0',
  hermit: '#8a6d4b',
  heron: '#5b6b7a',
  heronBeak: '#f5c542',
  pearl: '#fff6d8',
  gold: '#ffd23f',
  ink: '#20242e',
  paper: '#fff8e7',
  danger: '#ff5a4e',
};

export const SCORE = {
  shellHit: 300,
  snap: 1200,
  jellyPop: 400,
  hermitHit: 200,
  pearlSave: 500, // per pearl held when a wave clears
  starfish: 5000,
  bossHit: 800,
  bossKill: 20000,
};
export const CHAIN_MAX = 8;

export const CRAB = {
  radius: 46,
  speed: 420, // px per second
  snapRange: 150,
  snapArc: 1.15, // radians either side of aim
  snapCooldown: 0.45, // seconds
  shellSpeed: 780,
  shellMax: 6,
  shellRegen: 0.9, // seconds per shell
};

// Nine named tides. Each wave is a spawn list: [kind, delaySeconds, ...].
// kind: gull | gullPair | jelly | hermit | heron(boss) | starfish
export const WAVES = [
  { name: 'LOW TIDE', sub: 'Slow gulls — learn to flick shells.', spawns: ['gull', 'gull', 'gull', 'starfish', 'gull'] },
  { name: 'GULL RUSH', sub: 'Gulls dive in pairs — snap them close for x8!', spawns: ['gullPair', 'gull', 'gullPair', 'jelly', 'gullPair', 'starfish'] },
  { name: 'JELLY DRIFT', sub: 'Jellyfish sting on touch — pop them from afar.', spawns: ['jelly', 'gullPair', 'jelly', 'gull', 'jelly', 'gullPair', 'starfish'] },
  { name: 'HERMIT MARCH', sub: 'Hermit crabs scuttle in — they steal your shells.', spawns: ['hermit', 'hermit', 'gullPair', 'hermit', 'jelly', 'hermit', 'gullPair'] },
  { name: 'GREAT HERON', sub: 'The heron guards the tide — shell it down!', boss: true, spawns: ['heron', 'gull', 'gullPair', 'jelly', 'gull'] },
  { name: 'KING TIDE', sub: 'Everything faster. Hold the pools.', spawns: ['gullPair', 'jelly', 'gullPair', 'hermit', 'gullPair', 'jelly', 'gullPair', 'starfish'] },
  { name: 'STORM SURGE', sub: 'A mixed swarm rides the surge.', spawns: ['jelly', 'gullPair', 'hermit', 'gullPair', 'jelly', 'gullPair', 'hermit', 'gullPair'] },
  { name: 'PEARL PANIC', sub: 'Pearl thieves everywhere — guard the pools!', spawns: ['gullPair', 'gullPair', 'jelly', 'gullPair', 'hermit', 'gullPair', 'starfish'] },
  { name: 'HIGH TIDE', sub: 'The final push. The tide never stops.', spawns: ['gullPair', 'jelly', 'gullPair', 'hermit', 'gullPair', 'jelly', 'gullPair', 'hermit', 'gullPair'] },
];

export const MEDALS = {
  firstSnap: 'SHELL SHARPSHOOTER',
  bossDown: 'HERON TAMER',
  wave5: 'TIDE KEEPER',
  chain8: 'CHAIN MASTER',
};

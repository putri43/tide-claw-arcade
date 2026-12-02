// TIDE CLAW — shots. One file, one job: stage the four deterministic frames
// the screenshots are taken from. A staged world is built by hand (exact
// positions, exact score, exact banner), so the same seed always renders
// the same frame. No gameplay simulation is involved in a shot.

import { CRAB, FLOOR_Y, MEDALS } from './config.js';
import { createWorld, startWave } from './world.js';

function base(seed, score, chain, wave, lives = 3) {
  const w = createWorld(seed);
  w.score = score;
  w.chain = chain;
  w.bestChain = chain;
  w.lives = lives;
  w.wave = wave;
  w.waveState = 'fighting';
  w.spawnQueue = [];
  return w;
}

function gull(w, x, y, state, poolIdx = 1, hasPearl = false) {
  w.gulls.push({
    x, y, vx: 0, vy: 0, state,
    pool: w.pools[poolIdx], hasPearl,
    flap: 1.2, speed: 170,
  });
}

function shot(w, x, y, vx, vy) {
  w.shots.push({ x, y, vx, vy, r: 9 });
}

function float(w, x, y, text, color = '#ffd23f', size = 26) {
  w.floats.push({ x, y, text, life: 1.1, max: 1.1, color, size });
}

function cover(w) {
  // WAVE 3 "GULL RUSH": the densest frame. Crab mid-screen, three gulls
  // diving, shells in flight, a fresh snap popup, banner + medal up.
  w.banner = { title: 'WAVE 3 · GULL RUSH', sub: 'Gulls dive in pairs — snap them close for x8!', t: 0.4, dur: 2.4 };
  w.medal = { text: `NEW MEDAL! ${MEDALS.firstSnap}`, t: 0.4, dur: 3.2 };
  w.crab.x = 560;
  w.crab.y = 580;
  w.crab.aim = -0.9;
  w.crab.snapAnim = 0.22;
  w.shells = 4;
  gull(w, 430, 250, 'dive', 0);
  gull(w, 700, 210, 'dive', 1, true);
  gull(w, 900, 300, 'enter', 2);
  shot(w, 620, 420, 500, -420);
  shot(w, 480, 470, 300, -500);
  w.jellies.push({ x: 980, y: 330, vy: 40, sway: 1.5, r: 30 });
  w.hermits.push({ x: 300, y: FLOOR_Y - 6, dir: 1, speed: 45, r: 20 });
  w.pickups.push({ kind: 'starfish', x: 1120, y: 520, t: 1 });
  float(w, 640, 300, '+1,200 SNIP x8');
  float(w, 760, 380, '+300 SHELL x8', '#ffffff', 22);
  w.particles.push(
    { x: 430, y: 250, vx: 60, vy: -80, life: 0.8, max: 0.9, color: '#ffd23f', size: 4 },
    { x: 440, y: 260, vx: -70, vy: -60, life: 0.7, max: 0.9, color: '#ffffff', size: 3 },
    { x: 420, y: 240, vx: 40, vy: -100, life: 0.9, max: 0.9, color: '#ffd23f', size: 5 },
  );
  return w;
}

function tide(w) {
  // WAVE 1 "LOW TIDE": the first gull, the first shell, the first popup.
  w.banner = { title: 'WAVE 1 · LOW TIDE', sub: 'Slow gulls — learn to flick shells.', t: 0.4, dur: 2.4 };
  w.crab.x = 640;
  w.crab.y = 580;
  w.crab.aim = -1.1;
  w.shells = 5;
  gull(w, 560, 250, 'enter', 1);
  gull(w, 860, 260, 'enter', 2);
  shot(w, 600, 470, 260, -520);
  float(w, 600, 330, '+300 SHELL x2', '#ffffff', 22);
  return w;
}

function boss(w) {
  // WAVE 5 "GREAT HERON": the boss at ~60% health, feather storm, big score.
  w.banner = { title: 'WAVE 5 · GREAT HERON', sub: 'The heron guards the tide — shell it down!', t: 0.4, dur: 2.4 };
  w.heron = { x: 640, y: 350, hp: 14, maxHp: 24, state: 'hover', t: 2, vx: 0, vy: 0, swoopT: 3 };
  w.crab.x = 600;
  w.crab.y = 580;
  w.crab.aim = -1.3;
  w.shells = 3;
  gull(w, 420, 260, 'dive', 0);
  gull(w, 880, 240, 'enter', 2);
  shot(w, 620, 400, 200, -600);
  shot(w, 560, 440, 320, -480);
  w.feathers.push(
    { x: 600, y: 260, vy: 90, sway: 1, t: 0.5 },
    { x: 700, y: 300, vy: 90, sway: 2, t: 0.8 },
    { x: 520, y: 340, vy: 90, sway: 0.5, t: 0.3 },
  );
  w.jellies.push({ x: 1020, y: 380, vy: 40, sway: 2, r: 30 });
  float(w, 640, 300, '+800 HERON HIT x8');
  return w;
}

function over(w) {
  // GAME OVER: the card, the reason, the final score, the stats.
  w.over = true;
  w.overReason = 'A gull stole the last pearl!';
  w.wave = 5;
  w.lives = 0;
  w.bestChain = 8;
  w.stats.snips = 23;
  w.stats.shellHits = 41;
  w.stats.pearlsSaved = 1;
  w.crab.x = 560;
  w.crab.y = 580;
  gull(w, 700, 200, 'escape', 1, true);
  return w;
}

export function stageShot(name, seed = 1) {
  const makers = { cover, tide, boss, over };
  const make = makers[name];
  if (!make) throw new Error(`unknown shot: ${name}`);
  const scores = { cover: 1240800, tide: 12400, boss: 2840000, over: 1875400 };
  const chains = { cover: 8, tide: 2, boss: 8, over: 1 };
  const waves = { cover: 3, tide: 1, boss: 5, over: 5 };
  const w = base(seed, scores[name], chains[name], waves[name], name === 'over' ? 0 : 3);
  return make(w);
}

// Used by the live game: start wave 1 with its banner.
export function newGame(seed = 1) {
  const w = createWorld(seed);
  startWave(w, 1);
  return w;
}

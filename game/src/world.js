// TIDE CLAW — world. One file, one job: the game rules and state.
// Pure logic: no DOM, no canvas, no Date. Everything random comes from the
// seeded RNG, so the same seed always plays the same game.

import { CHAIN_MAX, CRAB, FLOOR_Y, MEDALS, POOLS, SCORE, VIEW, WAVES } from './config.js';
import { makeRng } from './random.js';

export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  // Fixed beach decor, drawn every frame so the sand is never empty.
  const decor = [];
  for (let i = 0; i < 90; i++) {
    decor.push({
      x: rng.range(0, VIEW.w), y: rng.range(430, VIEW.h - 8),
      r: rng.range(1, 3.5), tone: rng.pick(['#d9a85c', '#f4dc9e', '#c98f3e']),
    });
  }
  for (let i = 0; i < 14; i++) {
    decor.push({
      x: rng.range(40, VIEW.w - 40), y: rng.range(470, VIEW.h - 30),
      kind: rng.pick(['shell', 'star', 'weed']), a: rng.range(0, Math.PI * 2),
    });
  }
  return {
    rng, seed, tick: 0, decor,
    score: 0, hiScore: 1284000, chain: 1, bestChain: 1,
    lives: 3, wave: 1, waveState: 'banner', waveT: 0,
    pearls: 3,
    pools: POOLS.map((p) => ({ ...p, pearl: true })),
    shells: CRAB.shellMax, shellRegenT: 0, shootT: 0,
    crab: { x: 640, y: 560, aim: -Math.PI / 2, snapT: 0, walk: 0, snapAnim: 0 },
    gulls: [], hermits: [], jellies: [], shots: [], pickups: [],
    particles: [], floats: [],
    heron: null, feathers: [],
    spawnQueue: [], spawnT: 1.2,
    banner: null, medal: null,
    over: false, overReason: '',
    stats: { snips: 0, shellHits: 0, shotsFired: 0, pearlsSaved: 0, pops: 0 },
    shake: 0,
  };
}

export function startWave(w, n) {
  const def = WAVES[Math.min(n - 1, WAVES.length - 1)];
  w.wave = n;
  w.waveState = 'banner';
  w.waveT = 0;
  w.spawnQueue = [...def.spawns];
  w.spawnT = 1.4;
  w.banner = { title: `WAVE ${n} · ${def.name}`, sub: def.sub, t: 0, dur: 2.4 };
  if (def.boss) w.spawnQueue.unshift('heron');
  if (n === 5) showMedal(w, MEDALS.wave5);
}

export function showMedal(w, text) {
  w.medal = { text: `NEW MEDAL! ${text}`, t: 0, dur: 3.2 };
}

function addScore(w, base, x, y, label) {
  const pts = base * w.chain;
  w.score += pts;
  w.floats.push({ x, y, text: `+${pts.toLocaleString('en-US')}${label ? ' ' + label : ''} x${w.chain}`, life: 1.1, max: 1.1, color: '#ffd23f', size: 26 });
  if (w.chain < CHAIN_MAX) {
    w.chain += 1;
    w.bestChain = Math.max(w.bestChain, w.chain);
    if (w.chain === CHAIN_MAX) showMedal(w, MEDALS.chain8);
  }
  return pts;
}

function burst(w, x, y, color, n = 10, speed = 180) {
  for (let i = 0; i < n; i++) {
    const a = w.rng.range(0, Math.PI * 2);
    const s = w.rng.range(speed * 0.3, speed);
    w.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: w.rng.range(0.4, 0.9), max: 0.9, color, size: w.rng.range(2, 5) });
  }
}

function hurtCrab(w, reason) {
  if (w.over) return;
  w.lives -= 1;
  w.chain = 1;
  w.shake = 14;
  burst(w, w.crab.x, w.crab.y - 20, '#e8483f', 18, 260);
  if (w.lives <= 0) {
    w.over = true;
    w.overReason = reason;
    w.stats.pearlsSaved = w.pearls;
  }
}

function spawnOne(w, kind) {
  const rng = w.rng;
  if (kind === 'gull' || kind === 'gullPair') {
    const n = kind === 'gullPair' ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const pool = w.pools.filter((p) => p.pearl)[Math.floor(rng.next() * Math.max(1, w.pools.filter((p) => p.pearl).length))] || w.pools[1];
      w.gulls.push({
        x: rng.range(120, VIEW.w - 120), y: -30 - i * 46,
        vx: 0, vy: 0, state: 'enter', pool, hasPearl: false,
        flap: rng.range(0, 6), speed: rng.range(150, 190) * (1 + w.wave * 0.04),
      });
    }
  } else if (kind === 'jelly') {
    w.jellies.push({ x: rng.range(90, VIEW.w - 90), y: -40, vy: rng.range(34, 52), sway: rng.range(0, 6), r: 30 });
  } else if (kind === 'hermit') {
    const dir = rng.chance(0.5) ? 1 : -1;
    w.hermits.push({ x: dir > 0 ? -30 : VIEW.w + 30, y: FLOOR_Y - 6, dir, speed: rng.range(36, 55), r: 20 });
  } else if (kind === 'starfish') {
    w.pickups.push({ kind: 'starfish', x: rng.range(140, VIEW.w - 140), y: rng.range(470, 600), t: 0 });
  } else if (kind === 'heron') {
    w.heron = { x: VIEW.w / 2, y: 120, hp: 24, maxHp: 24, state: 'hover', t: 0, vx: 0, vy: 0, swoopT: 3 };
  }
}

function fireShell(w, tx, ty) {
  if (w.shells <= 0 || w.shootT > 0) return;
  const c = w.crab;
  const a = Math.atan2(ty - (c.y - 30), tx - c.x);
  w.shots.push({ x: c.x, y: c.y - 30, vx: Math.cos(a) * CRAB.shellSpeed, vy: Math.sin(a) * CRAB.shellSpeed, r: 9 });
  w.shells -= 1;
  w.shootT = 0.16;
  w.stats.shotsFired += 1;
}

function doSnap(w) {
  const c = w.crab;
  if (c.snapT > 0) return;
  c.snapT = CRAB.snapCooldown;
  c.snapAnim = 0.22;
  const aim = c.aim;
  let best = null;
  let bestD = CRAB.snapRange;
  const consider = (e, x, y, r) => {
    const dx = x - c.x;
    const dy = (y - 24) - (c.y - 30);
    const d = Math.hypot(dx, dy);
    if (d > CRAB.snapRange + r) return;
    let da = Math.abs(Math.atan2(dy, dx) - aim);
    if (da > Math.PI) da = Math.PI * 2 - da;
    if (da < CRAB.snapArc && d < bestD) { bestD = d; best = e; }
  };
  for (const g of w.gulls) consider(g, g.x, g.y, 26);
  for (const j of w.jellies) consider(j, j.x, j.y, 30);
  for (const h of w.hermits) consider(h, h.x, h.y, 20);
  if (w.heron) consider(w.heron, w.heron.x, w.heron.y + 30, 90);
  if (!best) return;
  burst(w, best.x, best.y, '#ffd23f', 16, 300);
  if (best.state !== undefined && w.gulls.includes(best)) {
    w.gulls.splice(w.gulls.indexOf(best), 1);
    addScore(w, SCORE.snap, best.x, best.y - 30, 'SNIP');
    w.stats.snips += 1;
    if (w.stats.snips === 1) showMedal(w, MEDALS.firstSnap);
  } else if (w.jellies.includes(best)) {
    w.jellies.splice(w.jellies.indexOf(best), 1);
    addScore(w, SCORE.jellyPop, best.x, best.y, 'POP');
    w.stats.pops += 1;
  } else if (w.hermits.includes(best)) {
    w.hermits.splice(w.hermits.indexOf(best), 1);
    addScore(w, SCORE.hermitHit, best.x, best.y - 20, 'CRUNCH');
  } else if (best === w.heron) {
    best.hp -= 3;
    addScore(w, SCORE.bossHit, best.x, best.y + 40, 'HERON HIT');
    if (best.hp <= 0) killHeron(w);
  }
}

function killHeron(w) {
  const h = w.heron;
  w.heron = null;
  burst(w, h.x, h.y, '#f5c542', 40, 380);
  burst(w, h.x, h.y, '#ffffff', 24, 300);
  addScore(w, SCORE.bossKill, h.x, h.y - 60, 'HERON DOWN!');
  showMedal(w, MEDALS.bossDown);
}

const TAU = Math.PI * 2;

export function updateWorld(w, input, dt = 1 / 60) {
  w.tick += 1;
  if (w.shake > 0) w.shake = Math.max(0, w.shake - 40 * dt);
  for (const p of w.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt; }
  w.particles = w.particles.filter((p) => p.life > 0);
  for (const f of w.floats) { f.y -= 42 * dt; f.life -= dt; }
  w.floats = w.floats.filter((f) => f.life > 0);
  if (w.banner) { w.banner.t += dt; if (w.banner.t > w.banner.dur) w.banner = null; }
  if (w.medal) { w.medal.t += dt; if (w.medal.t > w.medal.dur) w.medal = null; }
  if (w.over) return;

  const c = w.crab;
  c.snapT = Math.max(0, c.snapT - dt);
  c.snapAnim = Math.max(0, c.snapAnim - dt);
  w.shootT = Math.max(0, w.shootT - dt);

  // Shell ammo refills over time.
  if (w.shells < CRAB.shellMax) {
    w.shellRegenT += dt;
    if (w.shellRegenT >= CRAB.shellRegen) { w.shells += 1; w.shellRegenT = 0; }
  }

  // --- crab movement: mouse chase + arrows, clamped to the beach.
  const mx = input.pointerX;
  const my = Math.max(400, Math.min(FLOOR_Y, input.pointerY));
  const dx = mx - c.x;
  const dy = my - c.y;
  const d = Math.hypot(dx, dy);
  let vx = 0;
  let vy = 0;
  if (d > 6) { vx = (dx / d) * CRAB.speed; vy = (dy / d) * CRAB.speed; }
  if (input.isDown('arrowleft') || input.isDown('a')) vx -= CRAB.speed;
  if (input.isDown('arrowright') || input.isDown('d')) vx += CRAB.speed;
  if (input.isDown('arrowup') || input.isDown('w')) vy -= CRAB.speed;
  if (input.isDown('arrowdown') || input.isDown('s')) vy += CRAB.speed;
  c.x = Math.max(60, Math.min(VIEW.w - 60, c.x + vx * dt));
  c.y = Math.max(400, Math.min(FLOOR_Y, c.y + vy * dt));
  c.aim = Math.atan2(input.pointerY - (c.y - 30), input.pointerX - c.x);
  if (Math.abs(vx) + Math.abs(vy) > 10) c.walk += dt * 10;

  // --- actions.
  if (input.consumeClick()) fireShell(w, input.pointerX, input.pointerY);
  if (input.isDown(' ') || input.isDown('x')) doSnap(w);

  // --- wave banner, then spawning.
  if (w.waveState === 'banner') {
    w.waveT += dt;
    if (w.waveT > 2.4) w.waveState = 'fighting';
    return;
  }
  if (w.spawnQueue.length > 0) {
    w.spawnT -= dt;
    if (w.spawnT <= 0) {
      spawnOne(w, w.spawnQueue.shift());
      w.spawnT = w.rng.range(0.7, 1.4);
    }
  }

  // --- shells (player projectiles).
  for (const s of w.shots) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    for (const g of w.gulls) {
      if (Math.hypot(g.x - s.x, g.y - s.y) < 30) {
        g.dead = true; s.dead = true;
        burst(w, g.x, g.y, '#fbf7ef', 12, 240);
        addScore(w, SCORE.shellHit, g.x, g.y - 26, 'SHELL');
        w.stats.shellHits += 1;
      }
    }
    for (const j of w.jellies) {
      if (Math.hypot(j.x - s.x, j.y - s.y) < 34) {
        j.dead = true; s.dead = true;
        burst(w, j.x, j.y, '#e8a7d8', 12, 220);
        addScore(w, SCORE.jellyPop, j.x, j.y, 'POP');
        w.stats.pops += 1;
      }
    }
    for (const h of w.hermits) {
      if (Math.hypot(h.x - s.x, h.y - s.y) < 26) {
        h.dead = true; s.dead = true;
        burst(w, h.x, h.y, '#8a6d4b', 10, 200);
        addScore(w, SCORE.hermitHit, h.x, h.y - 20, 'CRUNCH');
      }
    }
    if (w.heron && Math.hypot(w.heron.x - s.x, w.heron.y + 30 - s.y) < 95) {
      s.dead = true;
      w.heron.hp -= 1;
      burst(w, s.x, s.y, '#f5c542', 8, 200);
      addScore(w, SCORE.bossHit, w.heron.x, w.heron.y + 70, 'HERON HIT');
      if (w.heron.hp <= 0) killHeron(w);
    }
    if (s.x < -20 || s.x > VIEW.w + 20 || s.y < -20 || s.y > VIEW.h + 20) s.dead = true;
  }
  w.shots = w.shots.filter((s) => !s.dead);
  w.gulls = w.gulls.filter((g) => !g.dead);
  w.jellies = w.jellies.filter((j) => !j.dead);
  w.hermits = w.hermits.filter((h) => !h.dead);

  // --- gulls: enter, dive for a pearl, escape with it.
  for (const g of w.gulls) {
    g.flap += dt * 10;
    const pool = g.pool;
    if (g.state === 'enter') {
      const tx = pool.x;
      const ty = 150;
      const a = Math.atan2(ty - g.y, tx - g.x);
      g.x += Math.cos(a) * g.speed * dt;
      g.y += Math.sin(a) * g.speed * dt;
      if (Math.hypot(tx - g.x, ty - g.y) < 40) g.state = 'dive';
    } else if (g.state === 'dive') {
      const a = Math.atan2(pool.y - g.y, pool.x - g.x);
      g.x += Math.cos(a) * g.speed * 1.7 * dt;
      g.y += Math.sin(a) * g.speed * 1.7 * dt;
      if (Math.hypot(pool.x - g.x, pool.y - g.y) < 34) {
        if (pool.pearl) { pool.pearl = false; w.pearls -= 1; g.hasPearl = true; }
        g.state = 'escape';
      }
      if (Math.hypot(c.x - g.x, (c.y - 30) - g.y) < 62) {
        g.state = 'escape';
        hurtCrab(w, 'A gull dive-bombed the crab!');
      }
    } else if (g.state === 'escape') {
      g.y -= g.speed * 1.9 * dt;
      g.x += (g.x < VIEW.w / 2 ? -1 : 1) * 60 * dt;
      if (g.y < -50) {
        g.gone = true;
        if (g.hasPearl) {
          w.chain = 1;
          w.floats.push({ x: VIEW.w / 2, y: 200, text: '-1 PEARL · CHAIN LOST', life: 1.4, max: 1.4, color: '#ff5a4e', size: 26 });
        }
      }
    }
  }
  w.gulls = w.gulls.filter((g) => !g.gone);

  // --- hermits scuttle toward the crab and steal shells.
  for (const h of w.hermits) {
    h.x += h.dir * h.speed * dt;
    if (h.x < 30) h.dir = 1;
    if (h.x > VIEW.w - 30) h.dir = -1;
    if (Math.hypot(c.x - h.x, c.y - h.y) < 58) {
      if (w.shells > 0) {
        w.shells -= 1;
        w.floats.push({ x: h.x, y: h.y - 30, text: 'SHELL STOLEN!', life: 1.2, max: 1.2, color: '#ff5a4e', size: 22 });
      }
      h.x += h.dir * 120;
      h.dir *= -1;
    }
  }

  // --- jellies drift down; a sting costs a life.
  for (const j of w.jellies) {
    j.sway += dt;
    j.y += j.vy * dt;
    j.x += Math.sin(j.sway * 2) * 24 * dt;
    if (Math.hypot(c.x - j.x, (c.y - 30) - j.y) < 66) {
      j.dead = true;
      hurtCrab(w, 'Stung by a jellyfish!');
    }
    if (j.y > VIEW.h + 50) j.dead = true;
  }
  w.jellies = w.jellies.filter((j) => !j.dead);

  // --- starfish pickup: worth big points, grabbed by touch.
  for (const p of w.pickups) {
    p.t += dt;
    if (Math.hypot(c.x - p.x, (c.y - 30) - p.y) < 70) {
      p.dead = true;
      burst(w, p.x, p.y, '#ffd23f', 18, 260);
      addScore(w, SCORE.starfish, p.x, p.y - 30, 'STARFISH!');
    }
    if (p.t > 9) p.dead = true;
  }
  w.pickups = w.pickups.filter((p) => !p.dead);

  // --- heron boss: hovers, swoops at the crab, drops feathers.
  const h = w.heron;
  if (h) {
    h.t += dt;
    h.swoopT -= dt;
    if (h.state === 'hover') {
      h.x += Math.sin(h.t * 0.9) * 60 * dt;
      h.y = 120 + Math.sin(h.t * 1.7) * 14;
      if (h.swoopT <= 0) { h.state = 'swoop'; h.vy = 0; }
    } else if (h.state === 'swoop') {
      const a = Math.atan2((c.y - 40) - h.y, c.x - h.x);
      h.x += Math.cos(a) * 420 * dt;
      h.y += Math.sin(a) * 420 * dt;
      if (w.rng.chance(0.25)) {
        w.feathers.push({ x: h.x, y: h.y + 40, vy: 90, sway: w.rng.range(0, 6), t: 0 });
      }
      if (Math.hypot(c.x - h.x, (c.y - 30) - (h.y + 30)) < 96) {
        h.state = 'hover';
        h.swoopT = 3.2;
        hurtCrab(w, 'The heron took the tide!');
      }
      if (h.y > 520) { h.state = 'hover'; h.swoopT = 3.2; }
    }
  }
  for (const f of w.feathers) {
    f.t += dt;
    f.y += f.vy * dt;
    f.x += Math.sin(f.t * 3) * 30 * dt;
    if (f.y > VIEW.h + 20) f.dead = true;
  }
  w.feathers = w.feathers.filter((f) => !f.dead);

  // --- wave clear: queue empty, field empty, boss gone.
  if (
    w.spawnQueue.length === 0 && w.gulls.length === 0 &&
    w.jellies.length === 0 && w.hermits.length === 0 && !w.heron &&
    w.waveState === 'fighting'
  ) {
    const bonus = w.pearls * SCORE.pearlSave * w.chain;
    w.score += bonus;
    w.floats.push({ x: VIEW.w / 2, y: 300, text: `WAVE CLEAR! PEARLS ${w.pearls} x ${SCORE.pearlSave} = +${bonus.toLocaleString('en-US')}`, life: 1.6, max: 1.6, color: '#ffd23f', size: 28 });
    w.pools.forEach((p) => { p.pearl = true; });
    w.pearls = 3;
    startWave(w, w.wave + 1);
  }
}

// TIDE CLAW — main. One file, one job: boot the game and run the loop.
// Fixed timestep (1/60), three screens (title, playing, game over), and a
// deterministic ?shot= mode that renders one staged frame and stops.

import { VIEW } from './config.js';
import { attachInput, createInput } from './input.js';
import { render } from './render.js';
import { newGame, stageShot } from './shots.js';
import { setMuted, sfx } from './audio.js';
import { updateWorld } from './world.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shotName = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');
const input = createInput();

if (shotName) {
  // Screenshot mode: one staged frame, no loop, no input.
  const w = stageShot(shotName, seed);
  render(ctx, w, 'playing');
  window.__shotDone = true;
} else {
  attachInput(input, canvas);
  let world = newGame(seed);
  let mode = 'title'; // title | playing | paused | over
  let muted = false;
  let lastSnips = 0;
  let lastHits = 0;
  let lastLives = 3;
  let lastWave = 1;

  function reset() {
    world = newGame(seed);
    mode = 'playing';
    lastSnips = 0;
    lastHits = 0;
    lastLives = 3;
    lastWave = 1;
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'm') {
      muted = !muted;
      setMuted(muted);
      return;
    }
    if (mode === 'title' && (k === ' ' || k === 'enter')) {
      reset();
      sfx.wave();
    } else if (mode === 'over' && k === 'r') {
      reset();
      sfx.wave();
    } else if (mode === 'playing' && k === 'r') {
      reset();
    } else if (k === 'p' && (mode === 'playing' || mode === 'paused')) {
      mode = mode === 'playing' ? 'paused' : 'playing';
    }
  });
  canvas.addEventListener('pointerdown', () => {
    if (mode === 'title') {
      reset();
      sfx.wave();
    }
  });

  let acc = 0;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (mode === 'playing') {
      acc += dt;
      while (acc >= 1 / 60) {
        updateWorld(world, input, 1 / 60);
        acc -= 1 / 60;
      }
      if (world.stats.snips > lastSnips) {
        sfx.snap();
        lastSnips = world.stats.snips;
      }
      if (world.stats.shellHits > lastHits) {
        sfx.hit();
        lastHits = world.stats.shellHits;
      }
      if (world.lives < lastLives) {
        sfx.hurt();
        lastLives = world.lives;
      }
      if (world.wave > lastWave) {
        sfx.wave();
        lastWave = world.wave;
      }
      if (world.over) {
        mode = 'over';
        sfx.over();
      }
    }
    render(ctx, world, mode);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// TIDE CLAW — render. One file, one job: draw the world on a canvas.
// Every frame is drawn from the world state alone: same state, same pixels.

import { CRAB, FLOOR_Y, PALETTE, VIEW } from './config.js';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = Math.max(3, size / 7);
  ctx.strokeStyle = 'rgba(20,18,26,0.85)';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function star(ctx, x, y, r, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i / (points * 2)) * TAU - Math.PI / 2;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawBackground(ctx, w) {
  // Warm sky.
  const sky = ctx.createLinearGradient(0, 0, 0, 430);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, '#c98a7a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, 430);
  // Sun with rays.
  ctx.save();
  ctx.translate(1120, 120);
  ctx.fillStyle = '#fff3c4';
  ctx.globalAlpha = 0.9;
  for (let i = 0; i < 12; i++) {
    ctx.rotate(TAU / 12);
    ctx.fillRect(52, -4, 26, 8);
  }
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, TAU);
  ctx.fill();
  ctx.restore();
  // Clouds.
  ctx.fillStyle = 'rgba(255,248,231,0.85)';
  for (const [cx, cy, s] of [[220, 110, 1], [520, 80, 0.7], [820, 140, 0.85]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70 * s, 20 * s, 0, 0, TAU);
    ctx.ellipse(cx + 40 * s, cy + 8 * s, 50 * s, 16 * s, 0, 0, TAU);
    ctx.fill();
  }
  // Sea band.
  const sea = ctx.createLinearGradient(0, 380, 0, 480);
  sea.addColorStop(0, PALETTE.seaLight);
  sea.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = sea;
  ctx.fillRect(0, 380, VIEW.w, 100);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const y = 398 + i * 18;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 32) {
      const yy = y + Math.sin((x + w.tick * 2 + i * 40) * 0.02) * 4;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Sand.
  const sand = ctx.createLinearGradient(0, 470, 0, VIEW.h);
  sand.addColorStop(0, PALETTE.sandLight);
  sand.addColorStop(1, PALETTE.sandDark);
  ctx.fillStyle = sand;
  ctx.fillRect(0, 470, VIEW.w, VIEW.h - 470);
  for (const d of w.decor) {
    ctx.fillStyle = d.tone;
    if (d.kind === 'shell') {
      ctx.beginPath();
      ctx.arc(d.x, d.y, 7, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#b98a4a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(d.x, d.y, 3.5, 0, TAU);
      ctx.stroke();
    } else if (d.kind === 'star') {
      star(ctx, d.x, d.y, 8, 5, '#e8917a');
    } else if (d.kind === 'weed') {
      ctx.strokeStyle = '#3f7d5a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.quadraticCurveTo(d.x + 8, d.y - 14, d.x + 2, d.y - 26);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, TAU);
      ctx.fill();
    }
  }
  // Tide pools with pearls.
  for (const p of w.pools) {
    ctx.fillStyle = PALETTE.sea;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.r, p.r * 0.42, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.r * 0.8, p.r * 0.32, 0, Math.PI * 1.1, Math.PI * 1.7);
    ctx.stroke();
    if (p.pearl) {
      const tw = 0.7 + Math.sin(w.tick * 0.08 + p.x) * 0.3;
      ctx.fillStyle = `rgba(255,246,216,${tw})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 6, 11, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(p.x - 3, p.y - 9, 4, 0, TAU);
      ctx.fill();
    }
  }
}

function drawCrab(ctx, w) {
  const c = w.crab;
  const bob = Math.sin(c.walk) * 3;
  ctx.save();
  ctx.translate(c.x, c.y + bob);
  // Legs.
  ctx.strokeStyle = PALETTE.crabDark;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 34, -8 + i * 10);
      ctx.lineTo(s * 58, 10 + i * 12);
      ctx.stroke();
    }
  }
  // Body.
  ctx.fillStyle = PALETTE.crab;
  ctx.beginPath();
  ctx.ellipse(0, -14, 58, 38, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PALETTE.crabLight;
  ctx.beginPath();
  ctx.ellipse(-10, -30, 28, 12, -0.2, 0, TAU);
  ctx.fill();
  // Eyes on stalks.
  for (const s of [-1, 1]) {
    ctx.strokeStyle = PALETTE.crabDark;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(s * 20, -44);
    ctx.lineTo(s * 26, -62);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(s * 26, -64, 9, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#20242e';
    ctx.beginPath();
    ctx.arc(s * 26 + 3, -64, 4.5, 0, TAU);
    ctx.fill();
  }
  // Claws toward the aim.
  const open = c.snapAnim > 0 ? 0.9 : 0.25 + Math.sin(w.tick * 0.06) * 0.08;
  for (const s of [-1, 1]) {
    const a = c.aim + s * open;
    const hx = Math.cos(a) * 66;
    const hy = -14 + Math.sin(a) * 66;
    ctx.fillStyle = PALETTE.claw;
    ctx.beginPath();
    ctx.arc(hx, hy, 19, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.crabDark;
    ctx.beginPath();
    ctx.arc(hx + Math.cos(a) * 13, hy + Math.sin(a) * 13, 8, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawGull(ctx, g) {
  const flap = Math.sin(g.flap) * 0.7;
  ctx.save();
  ctx.translate(g.x, g.y);
  // Dive trail.
  if (g.state === 'dive') {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-30, -70);
    ctx.stroke();
  }
  ctx.fillStyle = g.hasPearl ? '#ffe9a8' : '#ffffff';
  ctx.strokeStyle = 'rgba(32,36,46,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 17, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  // Wings.
  ctx.fillStyle = PALETTE.gullDark;
  ctx.save();
  ctx.rotate(-0.5 - flap * 0.4);
  ctx.beginPath();
  ctx.ellipse(-10, -18, 28, 10, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.rotate(0.5 + flap * 0.4);
  ctx.beginPath();
  ctx.ellipse(-10, 16, 26, 9, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
  // Head + beak.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(31, -8, 12, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(40, -11);
  ctx.lineTo(58, -5);
  ctx.lineTo(40, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#20242e';
  ctx.beginPath();
  ctx.arc(34, -10, 3.5, 0, TAU);
  ctx.fill();
  if (g.hasPearl) {
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.arc(0, 20, 9, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawJelly(ctx, j) {
  const p = 1 + Math.sin(j.sway * 3) * 0.08;
  ctx.save();
  ctx.translate(j.x, j.y);
  ctx.scale(p, 1 / p);
  ctx.fillStyle = PALETTE.jelly;
  ctx.beginPath();
  ctx.arc(0, 0, 28, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.jellyCore;
  ctx.beginPath();
  ctx.arc(0, -4, 12, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = PALETTE.jelly;
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 9, 2);
    ctx.quadraticCurveTo(i * 12, 22, i * 7 + Math.sin(j.sway * 4 + i) * 6, 38);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHermit(ctx, h) {
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.fillStyle = PALETTE.hermit;
  ctx.beginPath();
  ctx.arc(0, -10, 22, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#5f4630';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -10, 14, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = '#e8b48a';
  ctx.beginPath();
  ctx.ellipse(h.dir * 17, 0, 12, 7, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawHeron(ctx, h) {
  ctx.save();
  ctx.translate(h.x, h.y);
  const flap = Math.sin(h.t * 5) * 0.5;
  ctx.fillStyle = PALETTE.heron;
  ctx.save();
  ctx.rotate(-0.6 - flap * 0.3);
  ctx.beginPath();
  ctx.ellipse(-30, -30, 62, 20, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.rotate(0.6 + flap * 0.3);
  ctx.beginPath();
  ctx.ellipse(-30, 30, 58, 18, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
  // Body + neck + head.
  ctx.beginPath();
  ctx.ellipse(0, 0, 52, 30, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = PALETTE.heron;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(38, -10);
  ctx.quadraticCurveTo(70, -50, 62, -78);
  ctx.stroke();
  ctx.fillStyle = '#e8ecf2';
  ctx.beginPath();
  ctx.arc(62, -82, 16, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PALETTE.heronBeak;
  ctx.beginPath();
  ctx.moveTo(74, -86);
  ctx.lineTo(108, -78);
  ctx.lineTo(74, -74);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#20242e';
  ctx.beginPath();
  ctx.arc(66, -86, 3.5, 0, TAU);
  ctx.fill();
  // Health bar.
  ctx.fillStyle = 'rgba(20,18,26,0.7)';
  rr(ctx, -70, -128, 140, 14, 7);
  ctx.fill();
  ctx.fillStyle = PALETTE.danger;
  rr(ctx, -68, -126, 136 * (h.hp / h.maxHp), 10, 5);
  ctx.fill();
  text(ctx, 'GREAT HERON', 0, -136, 15, '#fff', 'center', 800);
  ctx.restore();
}

function drawShell(ctx, s) {
  ctx.save();
  // Motion trail so the shot reads at a glance.
  ctx.strokeStyle = 'rgba(255,246,216,0.8)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03);
  ctx.lineTo(s.x, s.y);
  ctx.stroke();
  ctx.translate(s.x, s.y);
  ctx.rotate(Math.atan2(s.vy, s.vx));
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#d9a85c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

function drawHUD(ctx, w) {
  // Top bar.
  ctx.fillStyle = 'rgba(24,20,32,0.92)';
  ctx.fillRect(0, 0, VIEW.w, 78);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(0, 78, VIEW.w, 4);
  // Lives: coral claw icons (filled = a claw left, grey = lost).
  text(ctx, 'CLAWS', 24, 26, 15, '#ffd9a0', 'left', 800);
  for (let i = 0; i < 3; i++) {
    const x = 34 + i * 30;
    ctx.fillStyle = i < w.lives ? PALETTE.crab : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(x, 50, 11, 0, TAU);
    ctx.fill();
    ctx.fillStyle = i < w.lives ? PALETTE.claw : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(x + 5, 50, 4.5, 0, TAU);
    ctx.fill();
  }
  text(ctx, `BEST ${w.hiScore.toLocaleString('en-US')}`, 24, 70, 14, '#c9c2b4', 'left', 700);
  // Score, huge, center.
  text(ctx, 'SCORE', 640, 28, 15, '#ffd9a0', 'center', 800);
  text(ctx, w.score.toLocaleString('en-US'), 640, 66, 46, '#ffffff', 'center', 900);
  // Chain bar under the score.
  const cw = 210;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, 640 - cw / 2, 70, cw, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#ff8c1a';
  rr(ctx, 640 - cw / 2, 70, cw * (w.chain / 8), 8, 4);
  ctx.fill();
  text(ctx, `CHAIN x${w.chain}`, 640 + cw / 2 + 12, 79, 16, '#ffd23f', 'left', 800);
  // Right: hi-score + wave.
  text(ctx, `HI-SCORE ${Math.max(w.hiScore, w.score).toLocaleString('en-US')}`, 1256, 26, 14, '#c9c2b4', 'right', 700);
  text(ctx, `WAVE ${w.wave} / 9`, 1256, 56, 30, '#ffffff', 'right', 900);
  const waveName = (w.banner ? w.banner.title.split('· ')[1] : '') || '';
  if (waveName) text(ctx, waveName, 1256, 74, 14, PALETTE.gold, 'right', 800);
  // Wave banner (big, centered).
  if (w.banner) {
    const a = Math.min(1, w.banner.t * 4);
    ctx.save();
    ctx.globalAlpha = a;
    const bw = 620;
    const bh = 96;
    const bx = (VIEW.w - bw) / 2;
    const by = 108;
    ctx.fillStyle = 'rgba(24,20,32,0.92)';
    rr(ctx, bx, by, bw, bh, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    rr(ctx, bx, by, bw, bh, 14);
    ctx.stroke();
    text(ctx, w.banner.title, 640, by + 44, 34, '#ffffff', 'center', 900);
    text(ctx, w.banner.sub, 640, by + 76, 17, '#ffd9a0', 'center', 700);
    ctx.restore();
  }
  // Medal badge.
  if (w.medal) {
    const a = Math.min(1, w.medal.t * 4);
    ctx.save();
    ctx.globalAlpha = a;
    const mw = 380;
    const mx = VIEW.w - mw - 24;
    const my = 216;
    ctx.fillStyle = '#5b2d8e';
    rr(ctx, mx, my, mw, 46, 12);
    ctx.fill();
    ctx.strokeStyle = '#c9a2ff';
    ctx.lineWidth = 2;
    rr(ctx, mx, my, mw, 46, 12);
    ctx.stroke();
    text(ctx, w.medal.text, mx + mw / 2, my + 30, 20, '#ffffff', 'center', 800);
    ctx.restore();
  }
  // Bottom bar: two rows so nothing overlaps.
  ctx.fillStyle = 'rgba(24,20,32,0.92)';
  ctx.fillRect(0, VIEW.h - 56, VIEW.w, 56);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(0, VIEW.h - 56, VIEW.w, 3);
  text(ctx, 'SHELL', 24, VIEW.h - 32, 15, '#ffd9a0', 'left', 800);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i < w.shells ? '#fff6d8' : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(96 + i * 22, VIEW.h - 37, 7, 0, TAU);
    ctx.fill();
  }
  text(ctx, 'CLICK: FLICK SHELL', 240, VIEW.h - 32, 14, '#c9c2b4', 'left', 700);
  const shore = `ON THE SHORE  gulls ${w.gulls.length} · crabs ${w.hermits.length} · jellies ${w.jellies.length}`;
  text(ctx, shore, 640, VIEW.h - 32, 15, '#ffffff', 'center', 700);
  text(ctx, `PEARLS ${w.pearls}/3`, 1256, VIEW.h - 32, 15, '#fff6d8', 'right', 800);
  text(ctx, 'Snap close: +1,200 x chain. One hit drops the chain!', 640, VIEW.h - 12, 14, PALETTE.gold, 'center', 700);
}

function drawTitle(ctx, w) {
  ctx.fillStyle = 'rgba(24,20,32,0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  text(ctx, 'TIDE CLAW', 640, 250, 92, '#ffffff', 'center', 900);
  text(ctx, 'Tide Pool Defender', 640, 300, 34, PALETTE.gold, 'center', 800);
  text(ctx, 'One rule: snap close, shoot far — don\u2019t let the gulls take the pearls.', 640, 360, 22, '#fff8e7', 'center', 700);
  text(ctx, 'Mouse / arrows: move · Click: flick shell · Space: claw snap', 640, 410, 20, '#c9c2b4', 'center', 700);
  text(ctx, 'R: restart · P: pause · M: mute', 640, 444, 20, '#c9c2b4', 'center', 700);
  const pulse = 0.65 + Math.sin(w.tick * 0.06) * 0.35;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'CLICK OR PRESS SPACE TO START', 640, 520, 26, '#ffd23f', 'center', 900);
  ctx.restore();
}

function drawGameOver(ctx, w) {
  ctx.fillStyle = 'rgba(24,20,32,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const cw = 640;
  const ch = 380;
  const cx = (VIEW.w - cw) / 2;
  const cy = (VIEW.h - ch) / 2;
  ctx.fillStyle = 'rgba(24,20,32,0.96)';
  rr(ctx, cx, cy, cw, ch, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  rr(ctx, cx, cy, cw, ch, 18);
  ctx.stroke();
  text(ctx, 'THE TIDE TOOK THE PEARLS', 640, cy + 62, 40, '#ff5a4e', 'center', 900);
  text(ctx, w.overReason, 640, cy + 104, 22, '#fff8e7', 'center', 700);
  text(ctx, 'FINAL SCORE', 640, cy + 152, 16, '#ffd9a0', 'center', 800);
  text(ctx, w.score.toLocaleString('en-US'), 640, cy + 212, 62, PALETTE.gold, 'center', 900);
  const s = w.stats;
  text(ctx, `Waves ${w.wave - 1} · Best chain x${w.bestChain} · Snips ${s.snips} · Pearls saved ${s.pearlsSaved}`, 640, cy + 258, 20, '#ffffff', 'center', 700);
  text(ctx, `Best score: ${Math.max(w.hiScore, w.score).toLocaleString('en-US')}`, 640, cy + 292, 17, '#c9c2b4', 'center', 700);
  const pulse = 0.65 + Math.sin(w.tick * 0.06) * 0.35;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'Press R to guard again', 640, cy + 344, 24, '#ffd23f', 'center', 900);
  ctx.restore();
}

export function render(ctx, w, mode) {
  ctx.save();
  if (w.shake > 0) {
    ctx.translate((Math.random() - 0.5) * w.shake, (Math.random() - 0.5) * w.shake);
  }
  drawBackground(ctx, w);
  for (const p of w.pickups) {
    star(ctx, p.x, p.y, 20 + Math.sin(p.t * 4) * 3, 5, '#ffd23f');
    text(ctx, '+5,000', p.x, p.y - 30, 14, '#ffd23f', 'center', 800);
  }
  for (const s of w.shots) drawShell(ctx, s);
  for (const f of w.feathers) {
    ctx.fillStyle = 'rgba(232,236,242,0.9)';
    ctx.beginPath();
    ctx.ellipse(f.x, f.y, 10, 4, Math.sin(f.t * 2), 0, TAU);
    ctx.fill();
  }
  for (const j of w.jellies) drawJelly(ctx, j);
  for (const h of w.hermits) drawHermit(ctx, h);
  if (w.heron) drawHeron(ctx, w.heron);
  for (const g of w.gulls) drawGull(ctx, g);
  drawCrab(ctx, w);
  for (const p of w.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of w.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.max);
    text(ctx, f.text, f.x, f.y, f.size, f.color, 'center', 900);
  }
  ctx.globalAlpha = 1;
  drawHUD(ctx, w);
  if (mode === 'title') drawTitle(ctx, w);
  if (w.over) drawGameOver(ctx, w);
  ctx.restore();
}

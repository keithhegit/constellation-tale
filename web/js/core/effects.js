// 全局视觉效果：星空背景、网格、屏幕震动、粒子。

import { DESIGN_W, DESIGN_H } from './canvas.js';
import { rand, randInt, TAU } from './utils.js';

// ============ 星空背景 ============
const stars = [];
function initStars() {
  if (stars.length) return;
  for (let i = 0; i < 220; i++) {
    stars.push({
      x: Math.random() * DESIGN_W,
      y: Math.random() * DESIGN_H,
      z: Math.random() * 1 + 0.2,
      r: Math.random() * 1.5 + 0.3,
      c: Math.random() < 0.85 ? 'rgba(180,200,255,' : 'rgba(179,136,255,'
    });
  }
}
initStars();

export function updateStars(dt, speedScale = 1) {
  for (const s of stars) {
    s.y += dt * 80 * s.z * speedScale;
    if (s.y > DESIGN_H) {
      s.y = -2;
      s.x = Math.random() * DESIGN_W;
    }
  }
}

export function drawStars(ctx) {
  for (const s of stars) {
    ctx.fillStyle = s.c + (0.3 + s.z * 0.6) + ')';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
}

// ============ HUD 网格底纹 ============
export function drawTechGrid(ctx, alpha = 0.06, step = 60) {
  ctx.save();
  ctx.strokeStyle = `rgba(98,232,255,${alpha})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= DESIGN_W; x += step) {
    ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, DESIGN_H);
  }
  for (let y = 0; y <= DESIGN_H; y += step) {
    ctx.moveTo(0, y + 0.5); ctx.lineTo(DESIGN_W, y + 0.5);
  }
  ctx.stroke();
  ctx.restore();
}

// ============ 屏幕震动 ============
let shakeT = 0;
let shakeAmp = 0;
let shakeOffset = { x: 0, y: 0 };

export function shake(amp = 8, duration = 0.25) {
  shakeAmp = Math.max(shakeAmp, amp);
  shakeT = Math.max(shakeT, duration);
}

export function updateShake(dt) {
  if (shakeT > 0) {
    shakeT -= dt;
    const a = shakeAmp * (shakeT > 0 ? shakeT / 0.25 : 0);
    shakeOffset.x = rand(-a, a);
    shakeOffset.y = rand(-a, a);
    if (shakeT <= 0) { shakeOffset.x = 0; shakeOffset.y = 0; shakeAmp = 0; }
  }
}

export function applyShake(ctx) {
  ctx.translate(shakeOffset.x, shakeOffset.y);
}

// ============ 粒子系统 ============
const particles = [];

export function spawnExplosion(x, y, color = '#ff9966', count = 24, baseSize = 4) {
  for (let i = 0; i < count; i++) {
    const ang = rand(0, TAU);
    const sp = rand(120, 380);
    particles.push({
      x, y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp,
      life: rand(0.35, 0.9),
      maxLife: rand(0.4, 0.9),
      size: rand(2, baseSize),
      color,
    });
  }
}

export function spawnHitSpark(x, y, color = '#ffffff') {
  for (let i = 0; i < 6; i++) {
    const ang = rand(0, TAU);
    const sp = rand(80, 180);
    particles.push({
      x, y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp,
      life: 0.25,
      maxLife: 0.25,
      size: rand(1.5, 3),
      color,
    });
  }
}

export function spawnPickupBurst(x, y, color = '#62e8ff') {
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * TAU;
    particles.push({
      x, y,
      vx: Math.cos(ang) * 120,
      vy: Math.sin(ang) * 120,
      life: 0.4,
      maxLife: 0.4,
      size: 2,
      color,
    });
  }
}

export function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

export function drawParticles(ctx) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = a;
    const r = p.size * a;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// 文字飘字（受伤/捡道具提示）
const floatTexts = [];
export function spawnFloatText(x, y, text, color = '#ffffff') {
  floatTexts.push({ x, y, text, color, life: 1, maxLife: 1, vy: -60 });
}
export function updateFloatTexts(dt) {
  for (let i = floatTexts.length - 1; i >= 0; i--) {
    const t = floatTexts[i];
    t.y += t.vy * dt;
    t.life -= dt;
    if (t.life <= 0) floatTexts.splice(i, 1);
  }
}
export function drawFloatTexts(ctx) {
  ctx.save();
  ctx.font = 'bold 18px Rajdhani, system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const t of floatTexts) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.fillStyle = t.color;
    ctx.shadowColor = t.color;
    ctx.shadowBlur = 8;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();
}

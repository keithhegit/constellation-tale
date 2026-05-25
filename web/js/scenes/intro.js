// Pilot briefing scene: large character animation on the left (spin-gun sequence),
// info panel on the right. No camera push-in; subtle frame around the character.

import { DESIGN_W, DESIGN_H } from '../core/canvas.js';
import { getAssets } from '../core/loader.js';
import { Input } from '../core/input.js';
import { drawTechGrid, drawStars, updateStars } from '../core/effects.js';
import { setScene } from '../core/scene.js';
import { GameScene } from './game.js';

const INTRO_FPS = 30;
const ENTER_FADE = 0.5;
const LETTERBOX_IN = 0.6;
const ENGAGE_FADE_IN = 0.8;

function makeDust(n) {
  const arr = [];
  for (let i = 0; i < n; i++) {
    arr.push({
      x: Math.random() * DESIGN_W,
      y: Math.random() * DESIGN_H,
      vx: (Math.random() - 0.5) * 8,
      vy: -10 - Math.random() * 14,
      r: 0.4 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.15 + Math.random() * 0.35,
    });
  }
  return arr;
}

export class IntroScene {
  constructor(charKey = 'h1') { this.charKey = charKey; }

  enter() {
    this.frames = getAssets().animations.intro_h1;
    this.shipImg = getAssets().ships.player_h1;
    this.t = 0;
    this.animDone = false;
    this.dust = makeDust(60);
    this.totalDur = this.frames.length / INTRO_FPS;
    this.btn = null;
    this.btnHover = false;
    this.flashT = 0.18;
  }

  update(dt) {
    this.t += dt;
    if (this.flashT > 0) this.flashT -= dt;
    updateStars(dt, 0.5);

    if (this.t >= this.totalDur) this.animDone = true;

    for (const p of this.dust) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.phase += dt * 1.5;
      if (p.y < -10) {
        p.y = DESIGN_H + 10;
        p.x = Math.random() * DESIGN_W;
      }
    }

    const m = Input.mouse;
    this.btnHover = m.inside && this.btn &&
      m.x >= this.btn.x && m.x <= this.btn.x + this.btn.w &&
      m.y >= this.btn.y && m.y <= this.btn.y + this.btn.h;

    const pressed = m.leftJustDown || Input.justPressed('Enter') || Input.justPressed('Space');
    if (pressed) {
      if (this.animDone) {
        setScene(new GameScene(this.charKey));
      } else if (this.t > 0.6) {
        this.t = this.totalDur;
        this.animDone = true;
      }
    }
  }

  draw(ctx) {
    drawStars(ctx);

    // Background purple haze focused around character
    const focusX = DESIGN_W * 0.30;
    const focusY = DESIGN_H * 0.55;
    const focusGrad = ctx.createRadialGradient(focusX, focusY, 40, focusX, focusY, DESIGN_W * 0.7);
    focusGrad.addColorStop(0, 'rgba(110, 60, 220, 0.35)');
    focusGrad.addColorStop(0.4, 'rgba(60, 30, 130, 0.18)');
    focusGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = focusGrad;
    ctx.fillRect(0, 0, DESIGN_W, DESIGN_H);

    drawTechGrid(ctx, 0.025, 100);

    const horizonY = DESIGN_H * 0.78;
    const hg = ctx.createLinearGradient(0, horizonY - 100, 0, horizonY + 60);
    hg.addColorStop(0, 'rgba(98,232,255,0)');
    hg.addColorStop(0.6, 'rgba(98,232,255,0.10)');
    hg.addColorStop(1, 'rgba(98,232,255,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, horizonY - 100, DESIGN_W, 160);

    // Hero animation (left side, no zoom)
    this._drawHeroAnimation(ctx, focusX, focusY);

    // Floating particles in front of background
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.dust) {
      const a = p.alpha * (0.7 + Math.sin(p.phase) * 0.3);
      ctx.fillStyle = `rgba(220, 200, 255, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Right info panel
    this._drawInfoPanel(ctx);

    // Scan lines
    ctx.save();
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = '#62e8ff';
    for (let y = 0; y < DESIGN_H; y += 3) ctx.fillRect(0, y, DESIGN_W, 1);
    ctx.restore();

    // Vignette
    const vg = ctx.createRadialGradient(
      DESIGN_W / 2, DESIGN_H / 2, DESIGN_H * 0.35,
      DESIGN_W / 2, DESIGN_H / 2, DESIGN_H * 0.85
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, DESIGN_W, DESIGN_H);

    // Letterbox (very slim so larger character + visible frame both fit)
    const barProgress = Math.min(1, this.t / LETTERBOX_IN);
    const barH = 16 * this._easeOutCubic(barProgress);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, DESIGN_W, barH);
    ctx.fillRect(0, DESIGN_H - barH, DESIGN_W, barH);

    ctx.strokeStyle = 'rgba(98,232,255,0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, barH + 0.5); ctx.lineTo(DESIGN_W, barH + 0.5);
    ctx.moveTo(0, DESIGN_H - barH - 0.5); ctx.lineTo(DESIGN_W, DESIGN_H - barH - 0.5);
    ctx.stroke();

    this._drawTopBar(ctx, barH);
    this._drawBottomBar(ctx, barH);

    // Intro white flash
    if (this.flashT > 0) {
      ctx.fillStyle = `rgba(255,255,255,${this.flashT / 0.18 * 0.8})`;
      ctx.fillRect(0, 0, DESIGN_W, DESIGN_H);
    }
  }

  _easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

  _drawHeroAnimation(ctx, heroCX, _heroCY_unused) {
    const totalFrames = this.frames.length;
    const idx = Math.min(totalFrames - 1, Math.floor(this.t * INTRO_FPS));
    const frame = this.frames[idx];
    if (!frame) return;

    // Larger display area (~1.7x previous size).
    // Layout math:
    //   letterbox barH = 16 (set in draw())
    //   pad = 8
    //   groundY = DESIGN_H - barH - pad = 696
    //   targetH must satisfy: groundY - targetH - pad >= barH  →  targetH <= 656
    //   We use 672 which slightly overlaps top letterbox by 8px (acceptable).
    const targetH = 672;                         // ≈ 1.71x of previous ~393
    const fitScale = targetH / frame.height;
    const h = targetH;
    const w = frame.width * fitScale;

    const groundY = DESIGN_H - 24;               // 696, just above bottom letterbox edge
    const heroCY = groundY - h / 2;

    // Frame box: tight square around image with small padding
    const pad = 8;
    const boxX = heroCX - w / 2 - pad;
    const boxY = heroCY - h / 2 - pad;
    const boxW = w + pad * 2;
    const boxH = h + pad * 2;

    const fadeIn = Math.min(1, this.t / ENTER_FADE);
    const rise = (1 - fadeIn) * 30;

    // Halo behind character (kept; pedestal removed per request)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const haloR = h * 0.55;
    const haloGrad = ctx.createRadialGradient(
      heroCX, heroCY, 30,
      heroCX, heroCY, haloR
    );
    haloGrad.addColorStop(0, `rgba(200, 140, 255, ${0.50 * fadeIn})`);
    haloGrad.addColorStop(0.45, `rgba(100, 50, 200, ${0.20 * fadeIn})`);
    haloGrad.addColorStop(1, 'rgba(40, 15, 80, 0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.ellipse(heroCX, heroCY, haloR * 0.9, haloR, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Character body
    ctx.save();
    ctx.globalAlpha = fadeIn;
    ctx.drawImage(frame, heroCX - w / 2, groundY - h + rise, w, h);
    ctx.restore();

    // === Clean square frame around the character display area ===
    ctx.save();
    ctx.globalAlpha = fadeIn;
    // Outer subtle dark fill on frame edges (just outline visual weight)
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(boxX, boxY, boxW, boxH);
    // Main purple border
    ctx.strokeStyle = 'rgba(179, 136, 255, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(boxX + 0.75, boxY + 0.75, boxW - 1.5, boxH - 1.5);
    ctx.restore();
  }

  _drawInfoPanel(ctx) {
    const rightCX = DESIGN_W * 0.78;
    const fadeIn = Math.min(1, Math.max(0, (this.t - 0.2) / 0.6));

    ctx.save();
    ctx.globalAlpha = fadeIn;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#5d7892';
    ctx.font = '300 11px Rajdhani, monospace';
    ctx.fillText('CALLSIGN', rightCX - 180, DESIGN_H * 0.18);

    ctx.strokeStyle = 'rgba(179,136,255,0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rightCX - 100, DESIGN_H * 0.18 - 4);
    ctx.lineTo(rightCX + 180, DESIGN_H * 0.18 - 4);
    ctx.stroke();

    // Big name
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 72px Rajdhani, system-ui, sans-serif';
    ctx.shadowColor = '#b388ff'; ctx.shadowBlur = 22;
    ctx.fillText('ASTRA', rightCX - 180, DESIGN_H * 0.26);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#b388ff';
    ctx.font = '500 16px Rajdhani, system-ui, sans-serif';
    ctx.fillText('NO.1  -  PURPLE LIGHTNING  -  STRIKER', rightCX - 180, DESIGN_H * 0.30);

    // Ship
    const shipCX = rightCX;
    const shipCY = DESIGN_H * 0.49;
    const shipH = 240;
    const shipW = shipH * (this.shipImg.width / this.shipImg.height);
    const wobble = Math.sin(this.t * 1.6) * 6;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sg = ctx.createRadialGradient(shipCX, shipCY, 0, shipCX, shipCY, shipH * 0.7);
    sg.addColorStop(0, 'rgba(98, 232, 255, 0.3)');
    sg.addColorStop(0.5, 'rgba(179, 136, 255, 0.18)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(shipCX, shipCY, shipH * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.drawImage(this.shipImg,
      shipCX - shipW / 2, shipCY - shipH / 2 + wobble,
      shipW, shipH);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#5d7892';
    ctx.font = '300 11px Rajdhani, monospace';
    ctx.fillText('STRIKE  CRAFT', shipCX, shipCY + shipH / 2 + 18);
    ctx.fillStyle = '#62e8ff';
    ctx.font = '700 16px Rajdhani, system-ui, sans-serif';
    ctx.shadowColor = '#62e8ff'; ctx.shadowBlur = 8;
    ctx.fillText('STARLIGHT - X1', shipCX, shipCY + shipH / 2 + 40);
    ctx.shadowBlur = 0;

    // Controls
    const ctrlY = DESIGN_H * 0.74;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#5d7892';
    ctx.font = '300 11px Rajdhani, monospace';
    ctx.fillText('CONTROLS', rightCX - 180, ctrlY);
    ctx.strokeStyle = 'rgba(98,232,255,0.4)';
    ctx.beginPath();
    ctx.moveTo(rightCX - 100, ctrlY - 4);
    ctx.lineTo(rightCX + 180, ctrlY - 4);
    ctx.stroke();

    const controls = [
      ['WASD / ARROWS', 'MOVE SHIP'],
      ['MOUSE',         'AUTO FOLLOW'],
      ['J / SHIFT',     'ULTIMATE'],
      ['P / ESC',       'PAUSE'],
    ];
    ctx.font = '500 13px Rajdhani, system-ui, sans-serif';
    controls.forEach((row, i) => {
      const y = ctrlY + 22 + i * 22;
      ctx.fillStyle = '#b388ff';
      ctx.textAlign = 'left';
      ctx.fillText(row[0], rightCX - 180, y);
      ctx.fillStyle = '#d6e8ff';
      ctx.textAlign = 'right';
      ctx.fillText(row[1], rightCX + 180, y);
    });

    // === ENGAGE button (right info panel area, below controls) ===
    const btnW = 360, btnH = 52;
    const btnX = rightCX - btnW / 2;
    const btnY = DESIGN_H - btnH - 26;       // ≈ 642  - 26 below bottom edge
    this.btn = { x: btnX, y: btnY, w: btnW, h: btnH };

    if (this.animDone) {
      const fade = Math.min(1, (this.t - this.totalDur) / ENGAGE_FADE_IN);
      const pulse = 0.75 + Math.sin(this.t * 4) * 0.25;
      ctx.save();
      ctx.globalAlpha = fade;

      // Fill + border
      ctx.fillStyle = this.btnHover
        ? 'rgba(179,136,255,0.5)'
        : `rgba(179,136,255,${0.22 * pulse})`;
      ctx.fillRect(btnX, btnY, btnW, btnH);
      ctx.strokeStyle = this.btnHover ? '#ffffff' : '#b388ff';
      ctx.lineWidth = this.btnHover ? 2.5 : 1.8;
      ctx.strokeRect(btnX + 0.9, btnY + 0.9, btnW - 1.8, btnH - 1.8);

      // Decorative outer corner brackets
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#b388ff';
      const ck = 14;
      ctx.beginPath();
      ctx.moveTo(btnX - 6, btnY - 6 + ck); ctx.lineTo(btnX - 6, btnY - 6); ctx.lineTo(btnX - 6 + ck, btnY - 6);
      ctx.moveTo(btnX + btnW + 6 - ck, btnY - 6); ctx.lineTo(btnX + btnW + 6, btnY - 6); ctx.lineTo(btnX + btnW + 6, btnY - 6 + ck);
      ctx.moveTo(btnX + btnW + 6, btnY + btnH + 6 - ck); ctx.lineTo(btnX + btnW + 6, btnY + btnH + 6); ctx.lineTo(btnX + btnW + 6 - ck, btnY + btnH + 6);
      ctx.moveTo(btnX + ck - 6, btnY + btnH + 6); ctx.lineTo(btnX - 6, btnY + btnH + 6); ctx.lineTo(btnX - 6, btnY + btnH + 6 - ck);
      ctx.stroke();

      // Label (two-line layout so it never overflows the 360px button)
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = '#b388ff';
      ctx.shadowBlur = this.btnHover ? 20 : 12;

      ctx.fillStyle = '#fff';
      ctx.font = '800 20px Rajdhani, system-ui, sans-serif';
      ctx.fillText('> ENGAGE', btnX + btnW / 2, btnY + btnH / 2 - 9);

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#d6e8ff';
      ctx.font = '500 11px Rajdhani, monospace';
      ctx.fillText('PRESS ENTER OR CLICK', btnX + btnW / 2, btnY + btnH / 2 + 12);
      ctx.restore();
    } else {
      // Placeholder slot showing system-check progress, gives users a target
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(btnX, btnY, btnW, btnH);
      ctx.strokeStyle = '#3a4a60';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(btnX + 0.6, btnY + 0.6, btnW - 1.2, btnH - 1.2);
      // Loading bar inside
      const progRatio = Math.min(1, this.t / this.totalDur);
      ctx.fillStyle = 'rgba(98,232,255,0.18)';
      ctx.fillRect(btnX + 6, btnY + btnH - 6, (btnW - 12) * progRatio, 2);
      // Label
      ctx.fillStyle = '#5d7892';
      ctx.font = '600 14px Rajdhani, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const dots = '.'.repeat(1 + Math.floor(this.t * 2) % 3);
      ctx.fillText(`SYSTEM  CHECK  ${dots}`,
        btnX + btnW / 2, btnY + btnH / 2 - 2);
      ctx.restore();
    }

    ctx.restore();
  }

  _drawTopBar(ctx, barH) {
    if (barH < 6) return;
    ctx.save();
    ctx.fillStyle = '#5d7892';
    ctx.font = '300 11px Rajdhani, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('[]  PILOT  BRIEFING', 30, barH / 2 + 4);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#62e8ff';
    ctx.font = '600 12px Rajdhani, monospace';
    ctx.fillText('CHAPTER  01  -  AWAKEN', DESIGN_W / 2, barH / 2 + 4);

    const totalFrames = this.frames.length;
    const idx = Math.min(totalFrames - 1, Math.floor(this.t * INTRO_FPS));
    ctx.textAlign = 'right';
    ctx.fillStyle = '#5d7892';
    ctx.fillText(`SEQ  ${String(idx + 1).padStart(3, '0')} / ${totalFrames}`,
      DESIGN_W - 30, barH / 2 + 4);
    ctx.restore();
  }

  _drawBottomBar(ctx, barH) {
    if (barH < 6) return;
    const cy = DESIGN_H - barH / 2;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Button moved to right info panel; bottom only shows skip / status hint.
    if (this.animDone) {
      ctx.fillStyle = 'rgba(93,120,146,0.85)';
      ctx.font = '300 11px Rajdhani, monospace';
      ctx.fillText('READY  -  CLICK ENGAGE OR PRESS ENTER', DESIGN_W / 2, cy);
    } else {
      const blink = 0.6 + Math.sin(this.t * 3.5) * 0.4;
      ctx.fillStyle = `rgba(93,120,146,${blink})`;
      ctx.font = '300 11px Rajdhani, monospace';
      ctx.fillText('ENTER / SPACE / CLICK TO SKIP', DESIGN_W / 2, cy);
    }
    ctx.restore();
  }
}

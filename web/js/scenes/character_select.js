// Immersive character select: both pilots stand together.
// Heroine 1 on the left, Heroine 2 on the right (visually shorter to reflect the character).

import { DESIGN_W, DESIGN_H } from '../core/canvas.js';
import { getAssets } from '../core/loader.js';
import { Input } from '../core/input.js';
import { drawTechGrid, drawStars, updateStars } from '../core/effects.js';
import { setScene } from '../core/scene.js';
import { IntroScene } from './intro.js';

export class CharacterSelectScene {
  enter() {
    this.t = 0;
    this.hovered = null;
    this.selected = 'h1';
    this.h1Punch = 0;
    this.h2Punch = 0;
    this.lockedShakeT = 0;
  }

  update(dt) {
    this.t += dt;
    updateStars(dt, 0.25);
    if (this.h1Punch > 0) this.h1Punch -= dt * 3;
    if (this.h2Punch > 0) this.h2Punch -= dt * 3;
    if (this.lockedShakeT > 0) this.lockedShakeT -= dt;

    const m = Input.mouse;
    this.hovered = null;
    if (m.inside) {
      if (this._inRect(m.x, m.y, this.h1Bounds)) this.hovered = 'h1';
      else if (this._inRect(m.x, m.y, this.h2Bounds)) this.hovered = 'h2';
      else if (this.btn && this._inRect(m.x, m.y, this.btn)) this.hovered = 'confirm';
    }

    if (m.leftJustDown) {
      if (this.hovered === 'h1') {
        this.selected = 'h1';
        this.h1Punch = 1;
      } else if (this.hovered === 'h2') {
        this.h2Punch = 1;
        this.lockedShakeT = 0.4;
      } else if (this.hovered === 'confirm' && this.selected === 'h1') {
        setScene(new IntroScene('h1'));
      }
    }
    if (Input.justPressed('ArrowRight') || Input.justPressed('KeyD')) {
      this.h2Punch = 1; this.lockedShakeT = 0.4;
    }
    if (Input.justPressed('ArrowLeft') || Input.justPressed('KeyA')) {
      this.selected = 'h1'; this.h1Punch = 1;
    }
    if (Input.justPressed('Enter') || Input.justPressed('Space')) {
      if (this.selected === 'h1') setScene(new IntroScene('h1'));
    }
  }

  _inRect(x, y, r) {
    return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  draw(ctx) {
    // ===== background layers =====
    drawStars(ctx);
    const bgGrad = ctx.createRadialGradient(
      DESIGN_W / 2, DESIGN_H * 0.62, 80,
      DESIGN_W / 2, DESIGN_H * 0.62, DESIGN_W * 0.7
    );
    bgGrad.addColorStop(0, 'rgba(80, 50, 160, 0.22)');
    bgGrad.addColorStop(0.6, 'rgba(20, 10, 50, 0.08)');
    bgGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, DESIGN_W, DESIGN_H);
    drawTechGrid(ctx, 0.035, 80);

    // Horizon light band
    const horizonY = DESIGN_H * 0.82;
    const horizGrad = ctx.createLinearGradient(0, horizonY - 80, 0, horizonY + 80);
    horizGrad.addColorStop(0, 'rgba(98,232,255,0)');
    horizGrad.addColorStop(0.5, 'rgba(98,232,255,0.12)');
    horizGrad.addColorStop(1, 'rgba(98,232,255,0)');
    ctx.fillStyle = horizGrad;
    ctx.fillRect(0, horizonY - 80, DESIGN_W, 160);

    // ===== title =====
    this._drawTitle(ctx);

    // ===== two pilots side-by-side =====
    const A = getAssets();
    const h1Img = A.characters.heroine_1;
    const h2Img = A.characters.heroine_2;

    const groundY = DESIGN_H * 0.78;
    const h1X = DESIGN_W * 0.36;
    const h2X = DESIGN_W * 0.64;

    // Heroine 2 is visibly shorter
    const h1H = 460;
    const h2H = 380;
    const h1W = h1H * (h1Img.width / h1Img.height);
    const h2W = h2H * (h2Img.width / h2Img.height);

    const h1Bob = Math.sin(this.t * 1.6) * 3;
    const h2Bob = Math.sin(this.t * 1.6 + 1.2) * 3;
    const h1Scale = 1 + (this.h1Punch > 0 ? this.h1Punch * 0.04 : 0);
    const h2Scale = 1 + (this.h2Punch > 0 ? this.h2Punch * 0.04 : 0);
    const h2Shake = this.lockedShakeT > 0 ? Math.sin(this.lockedShakeT * 60) * 6 : 0;

    const h1Y0 = groundY - h1H + h1Bob;
    const h2Y0 = groundY - h2H + h2Bob;
    const h1W2 = h1W * h1Scale;
    const h2W2 = h2W * h2Scale;
    const h1H2 = h1H * h1Scale;
    const h2H2 = h2H * h2Scale;

    this.h1Bounds = { x: h1X - h1W * 0.35, y: h1Y0, w: h1W * 0.7, h: h1H };
    this.h2Bounds = { x: h2X - h2W * 0.35, y: h2Y0, w: h2W * 0.7, h: h2H };

    const h1Active = this.hovered === 'h1' || this.selected === 'h1';
    const h2Active = this.hovered === 'h2';
    this._drawPedestal(ctx, h1X, groundY + 8, h1W * 0.7, h1Active, '#b388ff');
    this._drawPedestal(ctx, h2X, groundY + 8, h2W * 0.6, h2Active, '#5d7892');

    // Halo behind heroine 1
    if (h1Active) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const r = h1W * 0.55;
      const halo = ctx.createRadialGradient(h1X, h1Y0 + h1H * 0.45, 20, h1X, h1Y0 + h1H * 0.45, r);
      halo.addColorStop(0, 'rgba(179,136,255,0.55)');
      halo.addColorStop(0.5, 'rgba(120,60,200,0.25)');
      halo.addColorStop(1, 'rgba(60,30,120,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.ellipse(h1X, h1Y0 + h1H * 0.45, r, r * 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Heroine 1
    ctx.save();
    if (h1Active) {
      ctx.shadowColor = '#b388ff';
      ctx.shadowBlur = 28;
    }
    ctx.drawImage(h1Img, h1X - h1W2 / 2, h1Y0 - (h1H2 - h1H) / 2, h1W2, h1H2);
    ctx.restore();

    // Heroine 2 (locked: grayscale + dim)
    ctx.save();
    ctx.translate(h2Shake, 0);
    ctx.filter = h2Active ? 'grayscale(0.7) brightness(0.8)' : 'grayscale(0.9) brightness(0.55)';
    ctx.globalAlpha = h2Active ? 0.92 : 0.72;
    ctx.drawImage(h2Img, h2X - h2W2 / 2, h2Y0 - (h2H2 - h2H) / 2, h2W2, h2H2);
    ctx.restore();

    // ===== name tags =====
    this._drawNameTag(ctx, h1X, groundY + 22, 'NO.1 - ASTRA', 'PURPLE LIGHTNING', h1Active, false);
    this._drawNameTag(ctx, h2X, groundY + 22, 'NO.2 - LUNA', 'STAR WISH MAGE', false, true);

    // ===== "not available" flash =====
    if (this.lockedShakeT > 0 && this.hovered === 'h2') {
      const a = Math.min(1, this.lockedShakeT * 2.5);
      ctx.save();
      ctx.fillStyle = `rgba(255,209,102,${a})`;
      ctx.font = '600 14px Rajdhani, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 10;
      ctx.fillText('NOT AVAILABLE YET', h2X, h2Y0 - 16);
      ctx.restore();
    }

    // ===== deploy button =====
    this._drawDeployBtn(ctx);
  }

  _drawTitle(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#5d7892';
    ctx.font = '300 12px Rajdhani, system-ui, sans-serif';
    ctx.fillText('CHAPTER  01  -  SELECT  YOUR  PILOT', DESIGN_W / 2, 52);

    ctx.fillStyle = '#fff';
    ctx.font = '700 42px Rajdhani, system-ui, sans-serif';
    ctx.shadowColor = '#b388ff'; ctx.shadowBlur = 18;
    ctx.fillText('CHOOSE  YOUR  PILOT', DESIGN_W / 2, 92);
    ctx.restore();
  }

  _drawPedestal(ctx, cx, y, r, active, color) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(cx, y, r * 0.85, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(cx, y, r * 0.2, cx, y, r);
    if (active) {
      g.addColorStop(0, 'rgba(179,136,255,0.7)');
      g.addColorStop(0.45, 'rgba(120,60,220,0.4)');
      g.addColorStop(1, 'rgba(40,15,80,0)');
    } else {
      g.addColorStop(0, 'rgba(70,100,140,0.35)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, y, r, r * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = active ? 'rgba(255,255,255,0.85)' : 'rgba(100,150,200,0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, y, r * 0.78, r * 0.2, 0, Math.PI, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  _drawNameTag(ctx, cx, y, name, subtitle, active, locked) {
    ctx.save();
    ctx.textAlign = 'center';

    ctx.fillStyle = locked ? '#3a4a60' : (active ? '#b388ff' : '#62e8ff');
    ctx.font = '300 11px Rajdhani, system-ui, sans-serif';
    ctx.fillText(subtitle, cx, y - 4);

    ctx.fillStyle = locked ? '#5d7892' : '#ffffff';
    ctx.font = '700 22px Rajdhani, system-ui, sans-serif';
    if (active) { ctx.shadowColor = '#b388ff'; ctx.shadowBlur = 14; }
    ctx.fillText(name, cx, y + 18);
    ctx.shadowBlur = 0;

    const badge = active ? 'SELECTED' : (locked ? 'COMING SOON' : '');
    if (badge) {
      ctx.font = '700 10px Rajdhani, monospace';
      const tw = ctx.measureText(badge).width + 18;
      const bx = cx - tw / 2, by = y + 28, bh = 16;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(bx, by, tw, bh);
      ctx.strokeStyle = active ? '#b388ff' : '#ffd166';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, tw - 1, bh - 1);
      ctx.fillStyle = active ? '#b388ff' : '#ffd166';
      ctx.textBaseline = 'middle';
      ctx.fillText(badge, cx, by + bh / 2 + 0.5);
      ctx.textBaseline = 'alphabetic';
    }
    ctx.restore();
  }

  _drawDeployBtn(ctx) {
    const btnW = 300, btnH = 44;
    const y = DESIGN_H - 50;
    this.btn = { x: (DESIGN_W - btnW) / 2, y: y - btnH / 2, w: btnW, h: btnH };

    const hover = this.hovered === 'confirm';
    const pulse = 0.85 + Math.sin(this.t * 4) * 0.15;
    ctx.save();
    ctx.fillStyle = hover ? 'rgba(179,136,255,0.45)' : `rgba(179,136,255,${0.2 * pulse})`;
    ctx.fillRect(this.btn.x, this.btn.y, this.btn.w, this.btn.h);
    ctx.strokeStyle = hover ? '#ffffff' : '#b388ff';
    ctx.lineWidth = hover ? 2 : 1.5;
    ctx.strokeRect(this.btn.x + 0.5, this.btn.y + 0.5, this.btn.w - 1, this.btn.h - 1);
    const cs = 12;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.btn.x - 6, this.btn.y - 6);
    ctx.lineTo(this.btn.x - 6, this.btn.y - 6 + cs);
    ctx.moveTo(this.btn.x - 6, this.btn.y - 6);
    ctx.lineTo(this.btn.x - 6 + cs, this.btn.y - 6);
    ctx.moveTo(this.btn.x + this.btn.w + 6, this.btn.y + this.btn.h + 6);
    ctx.lineTo(this.btn.x + this.btn.w + 6, this.btn.y + this.btn.h + 6 - cs);
    ctx.moveTo(this.btn.x + this.btn.w + 6, this.btn.y + this.btn.h + 6);
    ctx.lineTo(this.btn.x + this.btn.w + 6 - cs, this.btn.y + this.btn.h + 6);
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = '700 16px Rajdhani, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (hover) { ctx.shadowColor = '#b388ff'; ctx.shadowBlur = 16; }
    ctx.fillText('> DEPLOY', this.btn.x + this.btn.w / 2, this.btn.y + this.btn.h / 2);
    ctx.restore();

    // Footer hint
    ctx.save();
    ctx.fillStyle = '#5d7892';
    ctx.font = '300 10px Rajdhani, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WASD / ARROWS / MOUSE TO MOVE  -  J / SHIFT FOR ULTIMATE  -  P / ESC PAUSE  -  F FULLSCREEN  -  M MUTE BGM',
      DESIGN_W / 2, DESIGN_H - 12);
    ctx.restore();
  }
}

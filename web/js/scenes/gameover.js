// Game Over：显示分数 / 存活时间 / 重玩按钮。

import { DESIGN_W, DESIGN_H } from '../core/canvas.js';
import { Input } from '../core/input.js';
import { setScene } from '../core/scene.js';
import { drawTechGrid, drawStars, updateStars } from '../core/effects.js';
import { drawPanel, drawButton, pointInRect } from '../core/ui.js';

export class GameOverScene {
  constructor(score, time) {
    this.score = score;
    this.time = time;
  }
  enter() {
    this.t = 0;
    this.hover = null;
  }

  update(dt) {
    this.t += dt;
    updateStars(dt, 0.4);

    const m = Input.mouse;
    this.hover = null;
    if (m.inside) {
      if (this.btnA && pointInRect(m.x, m.y, this.btnA.x, this.btnA.y, this.btnA.w, this.btnA.h)) {
        this.hover = 'retry';
      } else if (this.btnB && pointInRect(m.x, m.y, this.btnB.x, this.btnB.y, this.btnB.w, this.btnB.h)) {
        this.hover = 'menu';
      }
    }
    if (m.leftJustDown) {
      if (this.hover === 'retry') this._retry();
      else if (this.hover === 'menu') this._menu();
    }
    if (Input.justPressed('Enter') || Input.justPressed('Space')) this._retry();
    if (Input.justPressed('Escape')) this._menu();
  }

  async _retry() {
    const { GameScene } = await import('./game.js');
    setScene(new GameScene());
  }
  async _menu() {
    const { CharacterSelectScene } = await import('./character_select.js');
    setScene(new CharacterSelectScene());
  }

  draw(ctx) {
    drawStars(ctx);
    drawTechGrid(ctx, 0.06);

    // 大面板
    const w = 640, h = 380;
    const x = (DESIGN_W - w) / 2, y = (DESIGN_H - h) / 2;
    drawPanel(ctx, x, y, w, h, { accent: '#ff5577' });

    ctx.fillStyle = '#ff5577';
    ctx.font = '700 56px Rajdhani, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ff5577'; ctx.shadowBlur = 20;
    ctx.fillText('MISSION FAILED', DESIGN_W / 2, y + 90);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#fff';
    ctx.font = '300 14px Rajdhani, system-ui, sans-serif';
    ctx.fillText('MISSION DOWN', DESIGN_W / 2, y + 116);

    ctx.fillStyle = '#5d7892';
    ctx.font = '300 12px Rajdhani, system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', DESIGN_W / 2, y + 160);
    ctx.fillStyle = '#b388ff';
    ctx.font = '700 52px Rajdhani, system-ui, sans-serif';
    ctx.fillText(String(this.score).padStart(8, '0'), DESIGN_W / 2, y + 210);

    ctx.fillStyle = '#5d7892';
    ctx.font = '300 12px Rajdhani, system-ui, sans-serif';
    const m = Math.floor(this.time / 60);
    const s = this.time % 60;
    ctx.fillText(`SURVIVED ${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`,
      DESIGN_W / 2, y + 244);

    // 按钮
    const bw = 260, bh = 46;
    const gap = 24;
    this.btnA = { x: DESIGN_W / 2 - bw - gap / 2, y: y + h - 78, w: bw, h: bh };
    this.btnB = { x: DESIGN_W / 2 + gap / 2,      y: y + h - 78, w: bw, h: bh };
    drawButton(ctx, this.btnA.x, this.btnA.y, this.btnA.w, this.btnA.h,
      '> RETRY', this.hover === 'retry', '#b388ff');
    drawButton(ctx, this.btnB.x, this.btnB.y, this.btnB.w, this.btnB.h,
      '> MENU', this.hover === 'menu', '#62e8ff');
  }
}

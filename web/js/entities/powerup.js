// 道具掉落：S/W/P，向下飘落、玩家触碰拾取。

import { getAssets } from '../core/loader.js';
import { drawByHeight } from '../core/utils.js';
import { DESIGN_H } from '../core/canvas.js';

const TYPES = ['S', 'W', 'P'];

export class Powerup {
  static randType() {
    return TYPES[Math.floor(Math.random() * TYPES.length)];
  }

  constructor(x, y, type) {
    const A = getAssets();
    this.x = x;
    this.y = y;
    this.type = type || Powerup.randType();
    this.sprite = A.powerups[this.type];
    this.vy = 90 + Math.random() * 40;
    this.vx = (Math.random() - 0.5) * 30;
    this.radius = 22;
    this.t = 0;
    this.dead = false;
  }

  update(dt) {
    this.t += dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y > DESIGN_H + 50) this.dead = true;
  }

  draw(ctx) {
    // 光晕
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const r = 28 + Math.sin(this.t * 5) * 3;
    const color = this.type === 'S' ? 'rgba(98,232,255,0.5)'
               : this.type === 'W' ? 'rgba(255,120,200,0.5)'
                                   : 'rgba(255,180,80,0.5)';
    const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.replace(/0\.5\)/, '0)'));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(this.x, this.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    drawByHeight(ctx, this.sprite, this.x, this.y, 44);
  }
}

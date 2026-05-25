// BOSS：两种 BOSS，多阶段弹幕。

import { getAssets } from '../core/loader.js';
import { drawByHeight } from '../core/utils.js';
import { DESIGN_W, DESIGN_H } from '../core/canvas.js';
import { rand, TAU, pick } from '../core/utils.js';
import { Bullet } from './bullet.js';

export class Boss {
  /**
   * type: 'boss_1' | 'boss_2'
   * level: 出现的第几次（决定血量缩放）
   */
  constructor(type, level = 1) {
    const A = getAssets();
    this.type = type;
    this.sprite = A.bosses[type];
    this.level = level;
    // 难度强化：基础 600→800，每级增量 350→550（同类 BOSS 第二只起明显更硬）
    this.maxHp = 800 + (level - 1) * 550;
    this.hp = this.maxHp;
    this.x = DESIGN_W / 2;
    this.y = -200;
    this.targetY = 130;
    this.entering = true;
    this.t = 0;
    this.fireT = 0;
    this.radius = 90;
    this.drawH = type === 'boss_1' ? 220 : 200;
    this.dead = false;
    this.dx = 1; // 左右移动方向
    this.score = type === 'boss_1' ? 5000 : 8000;

    // BOSS1：绿色子弹弹幕；BOSS2：红色 + 粉色弹幕
    if (type === 'boss_1') {
      this.bulletA = A.bullets['ball_yellow'];
      this.bulletB = A.bullets['shuttle_yellow'];
    } else {
      this.bulletA = A.bullets['ball_red'];
      this.bulletB = A.bullets['shuttle_pink'];
    }
  }

  update(dt, bullets, player) {
    this.t += dt;
    if (this.entering) {
      this.y += (this.targetY - this.y) * Math.min(1, dt * 1.6);
      if (Math.abs(this.y - this.targetY) < 2) this.entering = false;
      return;
    }
    // 左右巡航
    this.x += this.dx * 80 * dt;
    if (this.x < 220) { this.x = 220; this.dx = 1; }
    if (this.x > DESIGN_W - 220) { this.x = DESIGN_W - 220; this.dx = -1; }

    // 射击：根据血量百分比选择模式
    this.fireT -= dt;
    if (this.fireT <= 0) {
      const ratio = this.hp / this.maxHp;
      if (this.type === 'boss_1') {
        this._fireBoss1(bullets, ratio, player);
      } else {
        this._fireBoss2(bullets, ratio, player);
      }
    }
  }

  _fireBoss1(bullets, ratio, player) {
    // 三种模式：环形 / 扇形 / 追踪
    const mode = (ratio > 0.66) ? 0 : (ratio > 0.33 ? 1 : 2);
    if (mode === 0) {
      // 8 方向环形
      const n = 8 + Math.floor((1 - ratio) * 4);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + this.t;
        bullets.push(new Bullet({
          x: this.x, y: this.y + 40,
          vx: Math.cos(a) * 240, vy: Math.sin(a) * 240,
          damage: 14, owner: 'enemy',
          sprite: this.bulletA, size: 24, radius: 8,
        }));
      }
      this.fireT = 0.48;
    } else if (mode === 1) {
      // 5 路向下扇形
      for (let i = -2; i <= 2; i++) {
        const a = Math.PI / 2 + i * 0.22;
        bullets.push(new Bullet({
          x: this.x, y: this.y + 40,
          vx: Math.cos(a) * 320, vy: Math.sin(a) * 320,
          damage: 14, owner: 'enemy',
          sprite: this.bulletB, size: 30, radius: 7,
          rotation: a + Math.PI / 2,
        }));
      }
      this.fireT = 0.28;
    } else {
      // 追踪 3 连发
      for (let i = 0; i < 3; i++) {
        const off = (i - 1) * 0.18;
        const dx = player.x - this.x, dy = player.y - this.y;
        const base = Math.atan2(dy, dx) + off;
        bullets.push(new Bullet({
          x: this.x, y: this.y + 40,
          vx: Math.cos(base) * 360, vy: Math.sin(base) * 360,
          damage: 16, owner: 'enemy',
          sprite: this.bulletA, size: 26, radius: 8,
        }));
      }
      this.fireT = 0.24;
    }
  }

  _fireBoss2(bullets, ratio, player) {
    // 双臂旋转 + 直射
    const arms = 2 + Math.floor((1 - ratio) * 2);
    for (let k = 0; k < arms; k++) {
      const base = this.t * 3.2 + (k * TAU / arms);
      for (let i = 0; i < 3; i++) {
        const a = base + i * 0.1;
        bullets.push(new Bullet({
          x: this.x, y: this.y + 30,
          vx: Math.cos(a) * 280, vy: Math.sin(a) * 280,
          damage: 14, owner: 'enemy',
          sprite: this.bulletA, size: 24, radius: 7,
        }));
      }
    }
    // 直射 4 路
    if (Math.random() < 0.4) {
      for (let i = -1; i <= 2; i++) {
        bullets.push(new Bullet({
          x: this.x + i * 40, y: this.y + 50,
          vx: 0, vy: 360,
          damage: 14, owner: 'enemy',
          sprite: this.bulletB, size: 32, radius: 8,
        }));
      }
    }
    this.fireT = 0.36 - (1 - ratio) * 0.20;
  }

  hit(dmg) {
    this.hp -= dmg;
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
    }
  }

  draw(ctx) {
    // 大招期间 BOSS 颜色染红表示扣血效果
    drawByHeight(ctx, this.sprite, this.x, this.y, this.drawH);

    // 血条（顶部）
    const w = 600, h = 12;
    const x = (DESIGN_W - w) / 2, y = 30;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.strokeStyle = '#62e8ff'; ctx.lineWidth = 1;
    ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#ff2a55'); grad.addColorStop(1, '#ff7faa');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w * (this.hp / this.maxHp), h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px Rajdhani, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`BOSS · ${this.type.toUpperCase()} · LV.${this.level}`, DESIGN_W / 2, y - 8);
    ctx.restore();
  }
}

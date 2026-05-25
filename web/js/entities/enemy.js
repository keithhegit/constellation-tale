// 敌方小兵：随机外形（16 种之一）、不同移动 pattern、向下射击。
// 血量随游戏时间增长。

import { getAssets } from '../core/loader.js';
import { drawByHeight } from '../core/utils.js';
import { DESIGN_W, DESIGN_H } from '../core/canvas.js';
import { rand, randInt, pick, TAU } from '../core/utils.js';
import { Bullet } from './bullet.js';

// 敌方子弹颜色（不能是紫色，紫色是玩家专属）
const ENEMY_BULLET_COLORS = ['red', 'yellow', 'blue', 'pink', 'cyan', 'orange'];

export class Enemy {
  /**
   * @param {object} opt
   *   spriteIndex 0..15
   *   x,y         初始位置
   *   pattern     'straight' | 'zigzag' | 'arc'
   *   hp          血量
   *   speed       竖直速度
   *   fireRate    射击间隔（秒），0 = 不射
   *   score       击杀得分
   */
  constructor(opt) {
    const A = getAssets();
    Object.assign(this, {
      pattern: 'straight',
      hp: 1, maxHp: 1,
      speed: 140,
      fireRate: 0,
      bornAt: performance.now(),
      _t: 0,
      _fireT: rand(0.3, 1.0),
      score: 100,
      dead: false,
      radius: 30,
      drawH: 64,
      angleBase: 0,
      bulletColor: pick(ENEMY_BULLET_COLORS),
    }, opt);
    this.sprite = A.enemies[opt.spriteIndex ?? randInt(0, 15)];
    this.bulletSprite = A.bullets['ball_' + this.bulletColor];
    this.maxHp = this.hp;
    this.startX = this.x;
  }

  update(dt, bullets, player) {
    this._t += dt;
    // 移动
    if (this.pattern === 'straight') {
      this.y += this.speed * dt;
    } else if (this.pattern === 'zigzag') {
      this.y += this.speed * dt;
      this.x = this.startX + Math.sin(this._t * 2.6) * 110;
    } else if (this.pattern === 'arc') {
      this.y += this.speed * dt;
      this.x += Math.cos(this._t * 1.5 + this.angleBase) * 90 * dt * 4;
    }
    if (this.y > DESIGN_H + 80) { this.dead = true; return; }

    // 射击：朝玩家方向
    if (this.fireRate > 0 && player && !player.dead) {
      this._fireT -= dt;
      if (this._fireT <= 0) {
        this._fireT = this.fireRate;
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const len = Math.hypot(dx, dy) || 1;
        const sp = 340;
        bullets.push(new Bullet({
          x: this.x, y: this.y + 16,
          vx: dx / len * sp, vy: dy / len * sp,
          damage: 12, owner: 'enemy',
          sprite: this.bulletSprite,
          size: 26, radius: 9,
          rotation: Math.atan2(dy, dx) + Math.PI / 2,
        }));
      }
    }
  }

  hit(dmg) {
    this.hp -= dmg;
    if (this.hp <= 0) this.dead = true;
  }

  draw(ctx) {
    drawByHeight(ctx, this.sprite, this.x, this.y, this.drawH);
    // 仅当 maxHp > 1 时显示血条
    if (this.maxHp > 1 && this.hp < this.maxHp) {
      const w = 42, h = 4;
      const x = this.x - w / 2, y = this.y - this.drawH / 2 - 10;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#ff5577';
      ctx.fillRect(x, y, w * (this.hp / this.maxHp), h);
    }
  }
}

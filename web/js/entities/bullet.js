// 子弹实体：通用类，区分 owner (player|enemy)、贴图、速度向量。

import { getAssets } from '../core/loader.js';
import { drawByHeight } from '../core/utils.js';
import { DESIGN_W, DESIGN_H } from '../core/canvas.js';

export class Bullet {
  /**
   * @param {object} opt
   *  x,y           中心坐标
   *  vx,vy         速度（px/s）
   *  damage        伤害
   *  owner         'player' | 'enemy'
   *  sprite        Image (从 getAssets().bullets[xxx])
   *  size          目标高度（px）
   *  radius        碰撞半径
   *  rotation      绘制角度
   */
  constructor(opt) {
    Object.assign(this, {
      damage: 1, rotation: 0, size: 28, radius: 8, dead: false,
    }, opt);
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // 出屏即销毁
    if (this.x < -60 || this.x > DESIGN_W + 60 || this.y < -60 || this.y > DESIGN_H + 60) {
      this.dead = true;
    }
  }

  draw(ctx) {
    drawByHeight(ctx, this.sprite, this.x, this.y, this.size, 1, this.rotation);
  }
}

// 大招：竖向紫色光柱（贯穿屏幕，跟随玩家位置），对落入光柱区域的敌人持续伤害；
// 右下角播放女主角出场动画 + 配音；玩家无敌 + 回血。

import { getAssets } from '../core/loader.js';
import { DESIGN_W, DESIGN_H } from '../core/canvas.js';
import { play } from '../core/audio.js';
import { TAU } from '../core/utils.js';

export const ULT_FPS = 30;

export class Ultimate {
  /**
   * 持续时长由序列帧总长决定（178 帧 @ 30fps = 5.93s）。
   */
  constructor(player, onEnemyKill) {
    const A = getAssets();
    this.player = player;
    this.onEnemyKill = onEnemyKill || (() => {});
    this.frames = A.animations.ult_h1;           // 女主角大招出场序列帧
    this.shipFrames = A.animations.ult_h1_ship;  // 4 帧战机大招紫色雷电柱
    this.audio = play('ult_h1', { volume: 1 });

    this.t = 0;
    this.dmgPerSec = 60;          // 每秒伤害
    this.done = false;
    this.shipFrameT = 0;
    this.shipFrameIdx = 0;

    // 竖向光柱宽度（半宽）
    this.beamW = 110;

    // 女主角动画：紧贴右下角播放
    this.animAnchorX = DESIGN_W + 360;
    this.animAnchorY = DESIGN_H + 220;
    this.animTargetAnchorX = DESIGN_W - 4;
    this.animTargetAnchorY = DESIGN_H - 4;
    this.animDrawH = DESIGN_H * 0.78;

    // 大招开始：回血
    this.player.healOnUlt();
  }

  /**
   * 每帧由 GameScene 传入最新的 enemies / bosses 引用，
   * 避免 GameScene 内部 `this.enemies = this.enemies.filter(...)`
   * 把数组替换后大招仍在迭代旧快照（导致移动时新生成的敌人吃不到伤害）。
   */
  update(dt, bullets, enemies, bosses) {
    this.t += dt;

    // 战机紫色雷电柱帧切换
    this.shipFrameT += dt;
    if (this.shipFrameT > 0.1) {
      this.shipFrameT = 0;
      this.shipFrameIdx = (this.shipFrameIdx + 1) % this.shipFrames.length;
    }

    // 右下角女主角动画入场缓动
    this.animAnchorX += (this.animTargetAnchorX - this.animAnchorX) * Math.min(1, dt * 7);
    this.animAnchorY += (this.animTargetAnchorY - this.animAnchorY) * Math.min(1, dt * 7);

    // ===== 竖向光柱判定（只用 X 距离，光柱贯穿整个屏幕高度） =====
    const px = this.player.x;
    const dmg = this.dmgPerSec * dt;

    // 销毁穿过光柱的敌方子弹
    for (const b of bullets) {
      if (b.owner === 'enemy' && Math.abs(b.x - px) < this.beamW) {
        b.dead = true;
      }
    }

    // 对处于光柱内的敌人持续伤害（包含半径，避免边缘漏判）
    if (enemies) {
      for (const e of enemies) {
        if (e.dead) continue;
        if (Math.abs(e.x - px) < this.beamW + (e.radius || 28)) {
          e.hit(dmg);
          if (e.dead && !e._counted) {
            e._counted = true;
            this.onEnemyKill(e);
          }
        }
      }
    }
    if (bosses) {
      for (const b of bosses) {
        if (b.dead || b.entering) continue;
        if (Math.abs(b.x - px) < this.beamW + (b.radius || 90)) {
          b.hit(dmg * 1.2);
          if (b.dead && !b._counted) {
            b._counted = true;
            this.onEnemyKill(b);
          }
        }
      }
    }

    // 结束判定
    const totalDur = this.frames.length / ULT_FPS;
    if (this.t >= totalDur) {
      this.done = true;
      this.player.endUlt();
    }
  }

  draw(ctx) {
    const px = this.player.x;
    const py = this.player.y;

    // ===== 1) 竖向紫色光柱 =====
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.75 + Math.sin(this.t * 30) * 0.2;
    const flicker = 0.9 + Math.sin(this.t * 60) * 0.1;

    // 外层紫色光晕
    const gv = ctx.createLinearGradient(px - this.beamW, 0, px + this.beamW, 0);
    gv.addColorStop(0,    'rgba(179,136,255,0)');
    gv.addColorStop(0.25, `rgba(150,80,255,${0.45 * pulse})`);
    gv.addColorStop(0.5,  `rgba(220,180,255,${0.85 * pulse})`);
    gv.addColorStop(0.75, `rgba(150,80,255,${0.45 * pulse})`);
    gv.addColorStop(1,    'rgba(179,136,255,0)');
    ctx.fillStyle = gv;
    ctx.fillRect(px - this.beamW, 0, this.beamW * 2, DESIGN_H);

    // 内层白色核心带
    const gvCore = ctx.createLinearGradient(px - 18, 0, px + 18, 0);
    gvCore.addColorStop(0,   'rgba(255,255,255,0)');
    gvCore.addColorStop(0.5, `rgba(255,255,255,${flicker})`);
    gvCore.addColorStop(1,   'rgba(255,255,255,0)');
    ctx.fillStyle = gvCore;
    ctx.fillRect(px - 18, 0, 36, DESIGN_H);

    // 玩家位置中心爆光
    const cg = ctx.createRadialGradient(px, py, 0, px, py, 220);
    cg.addColorStop(0, 'rgba(255,255,255,0.85)');
    cg.addColorStop(0.35, 'rgba(220,180,255,0.35)');
    cg.addColorStop(1, 'rgba(179,136,255,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(px, py, 220, 0, TAU);
    ctx.fill();
    ctx.restore();

    // ===== 2) 战机紫色雷电柱（4 帧轮播，从画面顶到玩家位置） =====
    const shipFrame = this.shipFrames[this.shipFrameIdx];
    if (shipFrame) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.92;
      const sw = shipFrame.width, sh = shipFrame.height;
      const drawH = py + 30;
      const drawW = drawH * (sw / sh) * 0.5;
      ctx.drawImage(shipFrame, px - drawW / 2, 0, drawW, drawH);
      ctx.restore();
    }

    // ===== 3) 右下角女主角出场动画（无白色背景，只保留紫色光晕外发光） =====
    const idx = Math.min(this.frames.length - 1, Math.floor(this.t * ULT_FPS));
    const frame = this.frames[idx];
    if (frame) {
      const h = this.animDrawH;
      const w = h * (frame.width / frame.height);
      const imgX = this.animAnchorX - w;
      const imgY = this.animAnchorY - h;

      // 紫色外发光（lighter 模式叠加，让人物从战斗背景中浮出）
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glowCX = imgX + w * 0.5;
      const glowCY = imgY + h * 0.45;
      const glowR  = Math.max(w, h) * 0.62;
      const glow = ctx.createRadialGradient(glowCX, glowCY, glowR * 0.2, glowCX, glowCY, glowR);
      glow.addColorStop(0,    'rgba(200,150,255,0.35)');
      glow.addColorStop(0.5,  'rgba(150,80,220,0.15)');
      glow.addColorStop(1,    'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(glowCX, glowCY, glowR * 0.95, glowR, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 人物本体
      ctx.drawImage(frame, imgX, imgY, w, h);
    }
  }
}

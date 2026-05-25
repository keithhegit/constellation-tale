// 玩家战机：移动、自动射击、血量/能量/三条命、道具加成、大招触发。

import { getAssets } from '../core/loader.js';
import { drawByHeight } from '../core/utils.js';
import { DESIGN_W, DESIGN_H } from '../core/canvas.js';
import { Bullet } from './bullet.js';
import { Input } from '../core/input.js';

export const PLAYER = {
  W: 76, H: 76,                  // 显示半尺寸基准（战机绘制高度）
  RADIUS: 22,                    // 碰撞半径
  MAX_HP: 100,
  MAX_LIVES: 3,
  MAX_ENERGY: 100,
  SPEED: 540,                    // 键盘移动速度
  FIRE_COOLDOWN: 0.13,           // 基础射击间隔
  BULLET_SPEED_BASE: 720,        // 基础子弹速度
  BULLET_SPEED_MAX: 4000,        // 子弹速度硬上限（防止飞太快撞穿）
  BULLET_SPEED_PER_LEVEL: 26,    // 每级 S 加成 +px/s
  BULLET_SPEED_MAX_LEVEL: 30,    // S 道具最多堆叠 30 次
  BULLET_SPEED_MAX_MUL: 9.0,     // 速度倍率上限 9x
  BULLET_COUNT_MAX: 10,          // W 道具上限：同时发射 10 颗
  BULLET_DMG_MAX: 999,           // P 道具上限：单发伤害 999
  RESPAWN_INVUL: 2.0,
  DRAW_HEIGHT: 86,
};

export class Player {
  constructor() {
    const A = getAssets();
    this.sprite = A.ships.player_h1;
    this.bulletSprite = A.bullets['shuttle_purple'];

    this.x = DESIGN_W / 2;
    this.y = DESIGN_H - 110;
    this.lives = PLAYER.MAX_LIVES;
    this.hp = PLAYER.MAX_HP;
    this.energy = PLAYER.MAX_ENERGY;  // 初始能量满，自带一次大招
    this.bulletSpeedLevel = 0;     // S 道具堆叠次数（0..30）
    this.bulletSpeedMul = 1.0;     // 由 level 派生（满级 9.0x）
    this.bulletCount = 1;          // W 道具堆叠（1..10）
    this.bulletDamage = 1;         // P 道具堆叠（1..999）
    this.fireTimer = 0;
    this.invul = 0;
    this.flashT = 0;
    this.ulting = false;
    this.dead = false; // 游戏结束
    this.controlMode = 'auto'; // 'auto' | 'mouse' | 'kb'
  }

  // ---------- 道具加成 ----------
  applyPowerup(type) {
    if (type === 'S') {
      if (this.bulletSpeedLevel < PLAYER.BULLET_SPEED_MAX_LEVEL) {
        this.bulletSpeedLevel++;
        // 速度倍率：基础 1.0 → 30 级时正好到 9.0x（每级 +8/30 ≈ 0.267）
        const perLevel = (PLAYER.BULLET_SPEED_MAX_MUL - 1.0) / PLAYER.BULLET_SPEED_MAX_LEVEL;
        this.bulletSpeedMul = 1.0 + this.bulletSpeedLevel * perLevel;
        return 'SPEED +1';
      }
      return 'SPEED MAX';
    }
    if (type === 'W') {
      if (this.bulletCount < PLAYER.BULLET_COUNT_MAX) {
        this.bulletCount++;
        return 'BULLETS +1';
      }
      return 'BULLETS MAX';
    }
    if (type === 'P') {
      if (this.bulletDamage < PLAYER.BULLET_DMG_MAX) {
        this.bulletDamage++;
        return 'DAMAGE +1';
      }
      return 'DAMAGE MAX';
    }
  }

  // ---------- 受击 ----------
  takeDamage(dmg) {
    if (this.invul > 0 || this.ulting) return false;
    this.hp -= dmg;
    this.flashT = 0.15;
    this.invul = 0.4; // 短暂硬直
    if (this.hp <= 0) {
      this.lives--;
      if (this.lives <= 0) {
        this.dead = true;
      } else {
        this.respawn();
      }
      return true; // 死亡
    }
    return false;
  }

  respawn() {
    this.hp = PLAYER.MAX_HP;
    this.x = DESIGN_W / 2;
    this.y = DESIGN_H - 110;
    this.invul = PLAYER.RESPAWN_INVUL;
  }

  // ---------- 能量 ----------
  addEnergy(v) {
    if (this.ulting) return;
    this.energy = Math.min(PLAYER.MAX_ENERGY, this.energy + v);
  }

  // ---------- 大招触发 ----------
  canUlt() { return this.energy >= PLAYER.MAX_ENERGY && !this.ulting && !this.dead; }
  consumeEnergyForUlt() { this.energy = 0; this.ulting = true; }
  endUlt() { this.ulting = false; }
  healOnUlt() {
    // 大招回血：把当前命的血加满，且能量清零
    this.hp = PLAYER.MAX_HP;
  }

  // ---------- 更新 ----------
  update(dt, bullets) {
    if (this.dead) return;
    if (this.flashT > 0) this.flashT -= dt;
    if (this.invul > 0) this.invul -= dt;

    // 移动
    const k = Input;
    let vx = 0, vy = 0;
    let kb = false;
    if (k.isDown('KeyA') || k.isDown('ArrowLeft'))  { vx -= 1; kb = true; }
    if (k.isDown('KeyD') || k.isDown('ArrowRight')) { vx += 1; kb = true; }
    if (k.isDown('KeyW') || k.isDown('ArrowUp'))    { vy -= 1; kb = true; }
    if (k.isDown('KeyS') || k.isDown('ArrowDown'))  { vy += 1; kb = true; }
    if (kb) {
      this.controlMode = 'kb';
      const len = Math.hypot(vx, vy) || 1;
      this.x += (vx / len) * PLAYER.SPEED * dt;
      this.y += (vy / len) * PLAYER.SPEED * dt;
    } else if (k.mouse.inside) {
      this.controlMode = 'mouse';
      // 平滑跟随鼠标
      const tx = k.mouse.x, ty = k.mouse.y;
      const lerp = Math.min(1, dt * 14);
      this.x += (tx - this.x) * lerp;
      this.y += (ty - this.y) * lerp;
    }

    // 边界
    const margin = 30;
    if (this.x < margin) this.x = margin;
    if (this.x > DESIGN_W - margin) this.x = DESIGN_W - margin;
    if (this.y < margin) this.y = margin;
    if (this.y > DESIGN_H - margin) this.y = DESIGN_H - margin;

    // 自动射击（大招期间不发普通弹，由大招处理伤害）
    if (!this.ulting) {
      this.fireTimer -= dt;
      if (this.fireTimer <= 0) {
        this.fire(bullets);
        this.fireTimer = PLAYER.FIRE_COOLDOWN;
      }
    }
  }

  // ---------- 发射 ----------
  fire(bullets) {
    const speed = Math.min(PLAYER.BULLET_SPEED_MAX, PLAYER.BULLET_SPEED_BASE * this.bulletSpeedMul);
    const count = this.bulletCount;
    const spread = Math.min(36, 9 * (count - 1)); // 度
    const startOff = -(count - 1) / 2;
    for (let i = 0; i < count; i++) {
      // 主流分布：count=1 直射；count>=2 扇形
      const t = startOff + i;
      const angDeg = t * spread / Math.max(1, (count - 1) / 2 || 1);
      const ang = -Math.PI / 2 + (angDeg * Math.PI / 180) * 0.3;
      // 出弹位置：战机两侧
      const baseY = this.y - PLAYER.DRAW_HEIGHT * 0.42;
      const offX = (count === 1) ? 0 : t * 14;
      bullets.push(new Bullet({
        x: this.x + offX,
        y: baseY,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        damage: this.bulletDamage,
        owner: 'player',
        sprite: this.bulletSprite,
        size: 36,
        radius: 9,
        rotation: ang + Math.PI / 2,
      }));
    }
  }

  // ---------- 绘制 ----------
  draw(ctx) {
    if (this.dead) return;
    const blink = this.invul > 0 && (Math.floor(this.invul * 16) % 2 === 0);
    if (blink) {
      ctx.save();
      ctx.globalAlpha = 0.45;
    }
    // 引擎尾焰光晕
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const t = performance.now() * 0.008;
    const flameH = 28 + Math.sin(t) * 4;
    const grad = ctx.createRadialGradient(this.x, this.y + PLAYER.DRAW_HEIGHT * 0.45, 4, this.x, this.y + PLAYER.DRAW_HEIGHT * 0.45 + flameH, 38);
    grad.addColorStop(0, 'rgba(200,160,255,0.9)');
    grad.addColorStop(1, 'rgba(120,40,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + PLAYER.DRAW_HEIGHT * 0.4 + flameH * 0.4, 22, flameH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawByHeight(ctx, this.sprite, this.x, this.y, PLAYER.DRAW_HEIGHT);

    if (this.flashT > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = this.flashT * 5;
      ctx.fillStyle = '#ff4d6d';
      ctx.beginPath();
      ctx.arc(this.x, this.y, PLAYER.RADIUS + 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (blink) ctx.restore();

    // 大招期间显示护盾
    if (this.ulting || this.invul > 0.5) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const r = PLAYER.RADIUS + 16 + Math.sin(performance.now() * 0.01) * 3;
      const g = ctx.createRadialGradient(this.x, this.y, r * 0.6, this.x, this.y, r);
      g.addColorStop(0, 'rgba(98,232,255,0)');
      g.addColorStop(0.7, 'rgba(98,232,255,0.4)');
      g.addColorStop(1, 'rgba(98,232,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(this.x, this.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
}

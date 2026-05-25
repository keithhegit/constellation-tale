// 主游戏场景：敌人生成、子弹、碰撞、BOSS、道具掉落、大招、HUD。

import { DESIGN_W, DESIGN_H } from '../core/canvas.js';
import { Input } from '../core/input.js';
import { setScene } from '../core/scene.js';
import { Player, PLAYER } from '../entities/player.js';
import { Enemy } from '../entities/enemy.js';
import { Boss } from '../entities/boss.js';
import { Powerup } from '../entities/powerup.js';
import { Ultimate } from '../entities/ultimate.js';
import {
  drawStars, updateStars, drawTechGrid,
  shake, updateShake, applyShake,
  spawnExplosion, spawnHitSpark, spawnPickupBurst,
  updateParticles, drawParticles,
  updateFloatTexts, drawFloatTexts, spawnFloatText,
} from '../core/effects.js';
import { drawHUD } from '../core/ui.js';
import { rand, randInt, pick, circleHit, clamp } from '../core/utils.js';
import { GameOverScene } from './gameover.js';

// 难度曲线：每隔 X 秒提升敌方 HP / 生成密度
const DIFFICULTY_TICK = 22;   // 22s 提升 1 阶段（原 30s，小兵更快变强）
const BASE_SPAWN_INTERVAL = 0.85;
const MIN_SPAWN_INTERVAL = 0.28;
const SPAWN_INTERVAL_PER_STAGE = 0.07;  // 出生间隔每阶段缩短量（原 0.06）
const ENEMY_SPEED_PER_STAGE = 12;       // 小兵速度每阶段增量（原 10）

// BOSS 触发：每 75 秒一只 BOSS（原 90s）
const BOSS_INTERVAL = 75;

export class GameScene {
  constructor(charKey = 'h1') {
    this.charKey = charKey;
  }

  enter() {
    this.player = new Player();
    this.bullets = [];
    this.enemies = [];
    this.bosses = [];
    this.powerups = [];
    this.ult = null;

    this.time = 0;
    this.spawnTimer = 0;
    this.bossTimer = BOSS_INTERVAL;
    this.bossCount = 0;
    this.score = 0;
    this.paused = false;

    // 加成累计（仅显示用）
    this.powerStats = { S: 0, W: 0, P: 0 };

    // 击杀回调（用于大招里复用）
    this.onKill = (e) => this._onKill(e);
  }

  // ============ 难度 ============
  difficultyStage() { return Math.floor(this.time / DIFFICULTY_TICK); }
  enemyBaseHp() { return 1 + this.difficultyStage(); }
  spawnInterval() {
    return Math.max(MIN_SPAWN_INTERVAL,
      BASE_SPAWN_INTERVAL - this.difficultyStage() * SPAWN_INTERVAL_PER_STAGE);
  }

  // ============ 敌人生成 ============
  _spawnEnemy() {
    const stage = this.difficultyStage();
    const x = rand(80, DESIGN_W - 80);
    const y = -40;
    const patterns = ['straight', 'zigzag', 'arc'];
    const pat = stage < 1 ? 'straight' : pick(patterns);
    const sprite = randInt(0, 15);

    const baseHp = this.enemyBaseHp();
    const speed = rand(110, 160) + stage * ENEMY_SPEED_PER_STAGE;
    const fireRate = stage >= 1 && Math.random() < 0.65 ? rand(1.4, 2.6) - stage * 0.05 : 0;

    this.enemies.push(new Enemy({
      x, y,
      spriteIndex: sprite,
      pattern: pat,
      hp: baseHp,
      speed,
      fireRate: Math.max(0.6, fireRate),
      score: 100 + stage * 30,
      drawH: 64,
      radius: 28,
      angleBase: rand(0, Math.PI * 2),
    }));
  }

  _spawnBoss() {
    this.bossCount++;
    // 交替 BOSS1/BOSS2
    const type = (this.bossCount % 2 === 1) ? 'boss_1' : 'boss_2';
    this.bosses.push(new Boss(type, Math.ceil(this.bossCount / 2)));
    shake(10, 0.4);
  }

  _onKill(enemy) {
    // 加分
    this.score += enemy.score || 100;
    // 爆炸特效
    const color = enemy instanceof Boss ? '#ff5577' : pick(['#ff9966','#62e8ff','#ffd166','#b388ff']);
    spawnExplosion(enemy.x, enemy.y, color, enemy instanceof Boss ? 60 : 18, enemy instanceof Boss ? 6 : 4);
    if (enemy instanceof Boss) shake(14, 0.5);
    // 能量
    this.player.addEnergy(enemy instanceof Boss ? 30 : 5);
    // 掉落
    const dropChance = enemy instanceof Boss ? 1.0 : 0.16;
    if (Math.random() < dropChance) {
      // BOSS 必掉 3 个不同道具，小兵掉 1 个
      if (enemy instanceof Boss) {
        ['S', 'W', 'P'].forEach((t, i) => {
          this.powerups.push(new Powerup(enemy.x + (i - 1) * 40, enemy.y, t));
        });
      } else {
        this.powerups.push(new Powerup(enemy.x, enemy.y));
      }
    }
  }

  // ============ 更新 ============
  update(dt) {
    // 暂停
    if (Input.justPressed('KeyP') || Input.justPressed('Escape')) {
      this.paused = !this.paused;
    }
    if (this.paused) return;

    updateStars(dt, 1.0);
    updateShake(dt);
    updateParticles(dt);
    updateFloatTexts(dt);

    this.time += dt;

    // 玩家
    this.player.update(dt, this.bullets);

    if (this.player.dead) {
      setScene(new GameOverScene(this.score, Math.floor(this.time)));
      return;
    }

    // 大招触发
    if (!this.ult && (Input.justPressed('KeyJ') || Input.justPressed('ShiftLeft') ||
        Input.justPressed('ShiftRight') || Input.justPressed('KeyQ'))) {
      if (this.player.canUlt()) {
        this.player.consumeEnergyForUlt();
        this.ult = new Ultimate(this.player, this.onKill);
        shake(8, 0.3);
        // 大招期间销毁所有敌方子弹
        for (const b of this.bullets) if (b.owner === 'enemy') b.dead = true;
      } else {
        spawnFloatText(this.player.x, this.player.y - 50, 'ENERGY NOT FULL', '#ff5577');
      }
    }

    // 大招更新（每帧把最新的 enemies/bosses 引用传进去，
    // 避免下面 this.enemies = filter(...) 替换数组后大招迭代到旧快照）
    if (this.ult) {
      this.ult.update(dt, this.bullets, this.enemies, this.bosses);
      if (this.ult.done) this.ult = null;
    }

    // 敌人生成（BOSS 出现时停止生成小兵，避免太乱）
    if (!this.bosses.length) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this._spawnEnemy();
        this.spawnTimer = this.spawnInterval();
        // 时常成波出现
        if (this.difficultyStage() >= 2 && Math.random() < 0.35) {
          for (let i = 0; i < 3; i++) {
            setTimeout(() => this._spawnEnemy(), i * 200);
          }
        }
      }
      // BOSS 计时
      this.bossTimer -= dt;
      if (this.bossTimer <= 0) {
        this._spawnBoss();
        this.bossTimer = BOSS_INTERVAL;
      }
    }

    // 敌人 / BOSS 更新
    for (const e of this.enemies) e.update(dt, this.bullets, this.player);
    for (const b of this.bosses) b.update(dt, this.bullets, this.player);

    // 子弹更新
    for (const b of this.bullets) b.update(dt);

    // 道具更新
    for (const p of this.powerups) p.update(dt);

    // 碰撞检测
    this._collide();

    // 清理
    this.bullets = this.bullets.filter(b => !b.dead);
    this.enemies = this.enemies.filter(e => !e.dead);
    this.bosses = this.bosses.filter(b => !b.dead);
    this.powerups = this.powerups.filter(p => !p.dead);
  }

  _collide() {
    const player = this.player;

    // 玩家子弹 vs 敌人
    for (const b of this.bullets) {
      if (b.dead || b.owner !== 'player') continue;
      // 敌人
      for (const e of this.enemies) {
        if (e.dead) continue;
        const dx = b.x - e.x, dy = b.y - e.y;
        const r = e.radius + b.radius;
        if (dx * dx + dy * dy <= r * r) {
          e.hit(b.damage);
          spawnHitSpark(b.x, b.y, '#b388ff');
          b.dead = true;
          if (e.dead) this._onKill(e);
          break;
        }
      }
      if (b.dead) continue;
      // BOSS
      for (const bs of this.bosses) {
        if (bs.dead || bs.entering) continue;
        const dx = b.x - bs.x, dy = b.y - bs.y;
        const r = bs.radius + b.radius;
        if (dx * dx + dy * dy <= r * r) {
          bs.hit(b.damage);
          spawnHitSpark(b.x, b.y, '#ff5577');
          // 击中 BOSS 也有少量能量（已削弱：0.2 → 0.05，避免舔屏速攒大招）
          player.addEnergy(0.05);
          b.dead = true;
          if (bs.dead) this._onKill(bs);
          break;
        }
      }
    }

    // 敌方子弹 vs 玩家
    if (!player.dead) {
      for (const b of this.bullets) {
        if (b.dead || b.owner !== 'enemy') continue;
        const dx = b.x - player.x, dy = b.y - player.y;
        const r = PLAYER.RADIUS + b.radius;
        if (dx * dx + dy * dy <= r * r) {
          b.dead = true;
          if (player.takeDamage(b.damage)) {
            // 玩家失去一条命
            spawnExplosion(player.x, player.y, '#ff9966', 36, 5);
            shake(12, 0.4);
            for (const bb of this.bullets) if (bb.owner === 'enemy') bb.dead = true;
          } else {
            spawnHitSpark(player.x, player.y, '#ff5577');
            shake(4, 0.15);
          }
        }
      }

      // 敌人直接撞玩家
      for (const e of this.enemies) {
        if (e.dead) continue;
        const dx = e.x - player.x, dy = e.y - player.y;
        const r = e.radius + PLAYER.RADIUS;
        if (dx * dx + dy * dy <= r * r) {
          e.hit(99); // 同归于尽
          this._onKill(e);
          spawnExplosion(e.x, e.y, '#ff9966', 24);
          if (player.takeDamage(20)) {
            spawnExplosion(player.x, player.y, '#ff9966', 36, 5);
            shake(12, 0.4);
            for (const bb of this.bullets) if (bb.owner === 'enemy') bb.dead = true;
          }
        }
      }
      // BOSS 撞击
      for (const bs of this.bosses) {
        if (bs.entering) continue;
        const dx = bs.x - player.x, dy = bs.y - player.y;
        const r = bs.radius + PLAYER.RADIUS;
        if (dx * dx + dy * dy <= r * r) {
          if (player.takeDamage(28)) {
            spawnExplosion(player.x, player.y, '#ff9966', 36, 5);
            shake(12, 0.4);
            for (const bb of this.bullets) if (bb.owner === 'enemy') bb.dead = true;
          }
        }
      }
    }

    // 玩家 vs 道具
    for (const p of this.powerups) {
      if (p.dead) continue;
      const dx = p.x - player.x, dy = p.y - player.y;
      const r = p.radius + PLAYER.RADIUS;
      if (dx * dx + dy * dy <= r * r) {
        const msg = player.applyPowerup(p.type);
        this.powerStats[p.type]++;
        spawnPickupBurst(p.x, p.y,
          p.type === 'S' ? '#62e8ff' : p.type === 'W' ? '#ff8ac8' : '#ffb480');
        spawnFloatText(player.x, player.y - 40, msg,
          p.type === 'S' ? '#62e8ff' : p.type === 'W' ? '#ff8ac8' : '#ffb480');
        p.dead = true;
      }
    }
  }

  // ============ 绘制 ============
  draw(ctx) {
    ctx.save();
    applyShake(ctx);

    drawStars(ctx);
    drawTechGrid(ctx, 0.04, 80);

    // 道具 - 子弹 - 敌人 - 玩家 - 特效 顺序
    for (const p of this.powerups) p.draw(ctx);
    // 先画敌方子弹（在敌人下方）
    for (const b of this.bullets) if (b.owner === 'enemy') b.draw(ctx);
    for (const e of this.enemies) e.draw(ctx);
    for (const bs of this.bosses) bs.draw(ctx);
    this.player.draw(ctx);
    // 玩家子弹画在玩家上方
    for (const b of this.bullets) if (b.owner === 'player') b.draw(ctx);

    drawParticles(ctx);
    drawFloatTexts(ctx);

    if (this.ult) this.ult.draw(ctx);

    ctx.restore();

    // HUD 不参与震动
    // HUD 显示玩家的实际数值（而非拾取次数），更直观
    const hudStats = {
      S: this.player.bulletSpeedLevel,
      W: this.player.bulletCount,
      P: this.player.bulletDamage,
    };
    drawHUD(ctx, this.player, this.score, this.time, hudStats);

    // 暂停遮罩
    if (this.paused) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(0, 0, DESIGN_W, DESIGN_H);
      ctx.fillStyle = '#fff';
      ctx.font = '700 64px Rajdhani, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PAUSED', DESIGN_W / 2, DESIGN_H / 2 - 20);
      ctx.fillStyle = '#62e8ff';
      ctx.font = '300 16px Rajdhani, system-ui, sans-serif';
      ctx.fillText('PRESS [P] OR [ESC] TO RESUME', DESIGN_W / 2, DESIGN_H / 2 + 30);
      ctx.restore();
    }
  }
}

// 公用 UI 绘制：HUD、按钮、面板。

import { DESIGN_W, DESIGN_H } from './canvas.js';

const FONT = 'Rajdhani, "Source Han Sans CN", system-ui, sans-serif';

// 面板背景（黑色科技风：半透明黑底 + 细青色边线 + 内描边）
export function drawPanel(ctx, x, y, w, h, opt = {}) {
  const accent = opt.accent || '#62e8ff';
  const fill = opt.fill || 'rgba(8,14,24,0.85)';
  ctx.save();
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  // 四角装饰
  const a = 14;
  ctx.beginPath();
  ctx.moveTo(x, y + a); ctx.lineTo(x, y); ctx.lineTo(x + a, y);
  ctx.moveTo(x + w - a, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + a);
  ctx.moveTo(x + w, y + h - a); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w - a, y + h);
  ctx.moveTo(x + a, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + h - a);
  ctx.lineWidth = 2;
  ctx.strokeStyle = accent;
  ctx.stroke();
  ctx.restore();
}

// 像素卡片按钮（点击区域是矩形）
export function drawButton(ctx, x, y, w, h, label, hover, accent = '#b388ff') {
  ctx.save();
  ctx.fillStyle = hover ? 'rgba(179,136,255,0.18)' : 'rgba(0,0,0,0.45)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = hover ? '#ffffff' : accent;
  ctx.lineWidth = hover ? 2 : 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = hover ? '#ffffff' : '#d6e8ff';
  ctx.font = '600 16px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (hover) { ctx.shadowColor = accent; ctx.shadowBlur = 12; }
  ctx.fillText(label, x + w / 2, y + h / 2);
  ctx.restore();
}

// HUD：血量条 + 能量条 + 命数 + 分数
export function drawHUD(ctx, player, score, time, powerupStats) {
  ctx.save();
  // 左侧栏：血量+能量
  const PADL = 24;
  const PADT = 24;

  // 标题
  ctx.font = '300 11px ' + FONT;
  ctx.fillStyle = '#5d7892';
  ctx.textAlign = 'left';
  ctx.fillText('HULL', PADL, PADT - 8);
  // 血条
  const barW = 280, barH = 14;
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(PADL, PADT, barW, barH);
  ctx.strokeStyle = '#18324a';
  ctx.strokeRect(PADL + 0.5, PADT + 0.5, barW - 1, barH - 1);
  const hpRatio = Math.max(0, player.hp / 100);
  const hpGrad = ctx.createLinearGradient(PADL, 0, PADL + barW, 0);
  if (hpRatio > 0.5) { hpGrad.addColorStop(0, '#62e8ff'); hpGrad.addColorStop(1, '#62ffae'); }
  else if (hpRatio > 0.25) { hpGrad.addColorStop(0, '#ffd166'); hpGrad.addColorStop(1, '#ff9966'); }
  else { hpGrad.addColorStop(0, '#ff2a55'); hpGrad.addColorStop(1, '#ff7faa'); }
  ctx.fillStyle = hpGrad;
  ctx.fillRect(PADL, PADT, barW * hpRatio, barH);

  // 数字
  ctx.fillStyle = '#fff';
  ctx.font = '600 12px ' + FONT;
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.max(0, Math.ceil(player.hp))} / 100`, PADL + barW, PADT - 8);

  // 能量条
  ctx.textAlign = 'left';
  ctx.fillStyle = '#5d7892';
  ctx.font = '300 11px ' + FONT;
  ctx.fillText('ENERGY', PADL, PADT + 22);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(PADL, PADT + 30, barW, barH);
  ctx.strokeStyle = '#18324a';
  ctx.strokeRect(PADL + 0.5, PADT + 30 + 0.5, barW - 1, barH - 1);
  const eg = ctx.createLinearGradient(PADL, 0, PADL + barW, 0);
  eg.addColorStop(0, '#5b3aa6');
  eg.addColorStop(1, '#b388ff');
  ctx.fillStyle = eg;
  ctx.fillRect(PADL, PADT + 30, barW * (player.energy / 100), barH);
  // 满能量闪烁
  if (player.canUlt && player.canUlt()) {
    const t = performance.now() * 0.01;
    ctx.fillStyle = `rgba(255,255,255,${0.4 + Math.sin(t) * 0.3})`;
    ctx.fillRect(PADL, PADT + 30, barW, barH);
    ctx.fillStyle = '#b388ff';
    ctx.font = '600 11px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText('PRESS [J / SHIFT] - ULTIMATE READY', PADL + barW, PADT + 22);
  } else {
    ctx.fillStyle = '#b388ff';
    ctx.font = '600 11px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.floor(player.energy)} / 100`, PADL + barW, PADT + 22);
  }

  // 命数（小飞机图标）
  ctx.textAlign = 'left';
  ctx.fillStyle = '#5d7892';
  ctx.font = '300 11px ' + FONT;
  ctx.fillText('LIVES', PADL, PADT + 60);
  for (let i = 0; i < 3; i++) {
    const cx = PADL + 10 + i * 26;
    const cy = PADT + 80;
    const alive = i < player.lives;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = alive ? '#b388ff' : 'rgba(120,120,140,0.25)';
    ctx.strokeStyle = alive ? '#ffffff' : '#3a3a48';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(7, 5);
    ctx.lineTo(0, 2);
    ctx.lineTo(-7, 5);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // 右侧：分数 + 时间 + 加成
  const right = DESIGN_W - PADL;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#5d7892';
  ctx.font = '300 11px ' + FONT;
  ctx.fillText('SCORE', right, PADT - 8);
  ctx.fillStyle = '#fff';
  ctx.font = '700 26px ' + FONT;
  ctx.fillText(String(score).padStart(8, '0'), right, PADT + 20);

  ctx.fillStyle = '#5d7892';
  ctx.font = '300 11px ' + FONT;
  ctx.fillText('TIME', right, PADT + 40);
  ctx.fillStyle = '#62e8ff';
  ctx.font = '600 14px ' + FONT;
  const m = Math.floor(time / 60);
  const s = Math.floor(time % 60);
  ctx.fillText(`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`, right, PADT + 58);

  // 加成显示（S/W/P 栈数）
  if (powerupStats) {
    const items = [
      { k: 'S', v: powerupStats.S, c: '#62e8ff' },
      { k: 'W', v: powerupStats.W, c: '#ff8ac8' },
      { k: 'P', v: powerupStats.P, c: '#ffb480' },
    ];
    const itemW = 72;     // 加宽以容纳 999
    const itemGap = 6;
    items.forEach((it, i) => {
      const x = right - itemW - i * (itemW + itemGap);
      const y = PADT + 78;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(x, y, itemW, 22);
      ctx.strokeStyle = it.c;
      ctx.strokeRect(x + 0.5, y + 0.5, itemW - 1, 21);
      ctx.fillStyle = it.c;
      ctx.font = '700 12px ' + FONT;
      ctx.textAlign = 'left';
      ctx.fillText(it.k, x + 7, y + 16);
      ctx.fillStyle = '#fff';
      ctx.font = '600 12px ' + FONT;
      ctx.textAlign = 'right';
      ctx.fillText('×' + it.v, x + itemW - 7, y + 16);
    });
  }

  ctx.restore();
}

// 点是否在矩形内
export function pointInRect(x, y, rx, ry, rw, rh) {
  return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh;
}

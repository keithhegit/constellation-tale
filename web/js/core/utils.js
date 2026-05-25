// 通用工具函数

export const TAU = Math.PI * 2;

export function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function rand(lo, hi) { return lo + Math.random() * (hi - lo); }
export function randInt(lo, hi) { return Math.floor(rand(lo, hi + 1)); }
export function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

export function aabb(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x &&
         a.y < b.y + b.h && a.y + a.h > b.y;
}

// 圆形碰撞：传入 {x,y,r}
export function circleHit(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y;
  const r = a.r + b.r;
  return dx * dx + dy * dy <= r * r;
}

/**
 * 等比例绘制图片，让它符合指定的最大宽 / 高（保持长宽比，居中绘制）。
 * cx, cy 是中心点。
 */
export function drawCentered(ctx, img, cx, cy, maxW, maxH, alpha = 1) {
  if (!img) return;
  const ratio = Math.min(maxW / img.width, maxH / img.height);
  const w = img.width * ratio;
  const h = img.height * ratio;
  if (alpha !== 1) { ctx.save(); ctx.globalAlpha = alpha; }
  ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
  if (alpha !== 1) ctx.restore();
}

/**
 * 在指定中心点处按目标高度绘制（按比例计算宽度）。
 */
export function drawByHeight(ctx, img, cx, cy, targetH, alpha = 1, rotation = 0) {
  if (!img) return;
  const ratio = targetH / img.height;
  const w = img.width * ratio;
  const h = targetH;
  ctx.save();
  if (alpha !== 1) ctx.globalAlpha = alpha;
  if (rotation) {
    ctx.translate(cx, cy);
    ctx.rotate(rotation);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
  } else {
    ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
  }
  ctx.restore();
}

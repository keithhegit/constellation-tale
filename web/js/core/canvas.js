// 全屏 Canvas 管理：固定逻辑分辨率 1280x720，按窗口比例缩放绘制。
// 所有游戏内坐标都基于 1280x720 设计，绘制时由本模块负责映射。

export const DESIGN_W = 1280;
export const DESIGN_H = 720;

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d', { alpha: false });

let scale = 1;
let offsetX = 0;
let offsetY = 0;
let dpr = window.devicePixelRatio || 1;

function resize() {
  dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';

  // 计算等比例缩放（letterbox）
  const sx = w / DESIGN_W;
  const sy = h / DESIGN_H;
  scale = Math.min(sx, sy);
  const dw = DESIGN_W * scale;
  const dh = DESIGN_H * scale;
  offsetX = (w - dw) / 2;
  offsetY = (h - dh) / 2;
}
window.addEventListener('resize', resize);
resize();

export function beginFrame() {
  // 清整个 device 像素画布（黑色 letterbox）
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // 切换到设计坐标系
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);
  // 默认背景（游戏内的"星空底色"）
  ctx.fillStyle = '#03060c';
  ctx.fillRect(0, 0, DESIGN_W, DESIGN_H);
}

export function getCtx() { return ctx; }
export function getCanvas() { return canvas; }
export function getDesignSize() { return { w: DESIGN_W, h: DESIGN_H }; }

// 把设备坐标 (clientX, clientY) 转为设计坐标
export function clientToDesign(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const cx = (clientX - rect.left) - offsetX;
  const cy = (clientY - rect.top) - offsetY;
  return { x: cx / scale, y: cy / scale };
}

export function requestFullscreen() {
  const el = document.documentElement;
  const fn = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
  if (fn) fn.call(el).catch(() => {});
}

export function exitFullscreen() {
  const fn = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
  if (fn && document.fullscreenElement) fn.call(document).catch(() => {});
}

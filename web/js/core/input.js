// 全局输入：键盘 + 鼠标 + 触摸。
// 提供 keys（按下集合）、mouse（在设计坐标系下的位置 + 按键状态）、justPressed 一次性触发。

import { clientToDesign, getCanvas } from './canvas.js';

const _keys = new Set();
const _justPressed = new Set();
const mouse = { x: 0, y: 0, inside: false, down: false, leftJustDown: false };

window.addEventListener('keydown', (e) => {
  const k = e.code;
  if (!_keys.has(k)) _justPressed.add(k);
  _keys.add(k);
  // 防止方向键滚屏、空格滚屏
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(k)) e.preventDefault();
});
window.addEventListener('keyup', (e) => {
  _keys.delete(e.code);
});

function updateMouseFromEvent(e) {
  const p = clientToDesign(e.clientX, e.clientY);
  mouse.x = p.x;
  mouse.y = p.y;
  mouse.inside = true;
}

const canvas = getCanvas();
canvas.addEventListener('mousemove', updateMouseFromEvent);
canvas.addEventListener('mouseleave', () => { mouse.inside = false; });
canvas.addEventListener('mousedown', (e) => {
  if (e.button === 0) {
    mouse.down = true;
    mouse.leftJustDown = true;
  }
});
canvas.addEventListener('mouseup', (e) => {
  if (e.button === 0) mouse.down = false;
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// 触摸支持
canvas.addEventListener('touchstart', (e) => {
  const t = e.touches[0];
  if (t) { updateMouseFromEvent(t); mouse.down = true; mouse.leftJustDown = true; }
  e.preventDefault();
}, { passive: false });
canvas.addEventListener('touchmove', (e) => {
  const t = e.touches[0];
  if (t) updateMouseFromEvent(t);
  e.preventDefault();
}, { passive: false });
canvas.addEventListener('touchend', () => { mouse.down = false; }, { passive: false });

export const Input = {
  isDown(code) { return _keys.has(code); },
  justPressed(code) { return _justPressed.has(code); },
  mouse,
  endFrame() {
    _justPressed.clear();
    mouse.leftJustDown = false;
  },
};

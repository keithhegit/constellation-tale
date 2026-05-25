// 场景管理器：维护当前场景，提供切换；每场景实现 update(dt) / draw(ctx)。

let current = null;
let pending = null;

export function setScene(scene) {
  // 延迟到当前帧结束时切换，避免在 update 中切换破坏迭代
  pending = scene;
}

export function applyPending() {
  if (pending) {
    if (current && current.exit) current.exit();
    current = pending;
    pending = null;
    if (current && current.enter) current.enter();
  }
}

export function update(dt) {
  if (current && current.update) current.update(dt);
}

export function draw(ctx) {
  if (current && current.draw) current.draw(ctx);
}

export function getCurrent() { return current; }

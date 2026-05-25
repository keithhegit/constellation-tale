// 音频管理：基于 HTMLAudio，支持多实例叠加播放和音量控制。

const sounds = new Map(); // key -> HTMLAudioElement template
let masterVolume = 0.8;

export function registerAudio(key, audioEl) {
  sounds.set(key, audioEl);
}

export function play(key, { volume = 1, loop = false } = {}) {
  const tpl = sounds.get(key);
  if (!tpl) return null;
  // 克隆一个新的 Audio 实例，允许叠加
  const a = tpl.cloneNode();
  a.volume = Math.min(1, Math.max(0, volume * masterVolume));
  a.loop = loop;
  const p = a.play();
  if (p && p.catch) p.catch(() => {/* 浏览器策略阻止 */});
  return a;
}

export function setMasterVolume(v) {
  masterVolume = Math.min(1, Math.max(0, v));
}

export function getMasterVolume() { return masterVolume; }

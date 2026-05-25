// 入口：加载资源 → 显示开始遮罩 → 启动场景循环。

import { beginFrame, getCtx, requestFullscreen, exitFullscreen } from './core/canvas.js';
import { loadAll } from './core/loader.js';
import { registerAudio } from './core/audio.js';
import { applyPending, setScene, update as sceneUpdate, draw as sceneDraw, getCurrent } from './core/scene.js';
import { Input } from './core/input.js';
import { play, setMasterVolume } from './core/audio.js';
import { CharacterSelectScene } from './scenes/character_select.js';

const loadingEl = document.getElementById('loading-screen');
const fillEl = document.getElementById('loading-fill');
const pctEl = document.getElementById('loading-percent');
const detailEl = document.getElementById('loading-detail');

let bgmInstance = null;

async function boot() {
  try {
    const assets = await loadAll((loaded, total, src) => {
      const p = (loaded / total) * 100;
      fillEl.style.width = p.toFixed(1) + '%';
      pctEl.textContent = Math.floor(p) + '%';
      const short = src.length > 60 ? '…' + src.slice(-60) : src;
      detailEl.textContent = `> ${short}  [${loaded}/${total}]`;
    });

    // 注册音频
    if (assets.audio) {
      for (const k of Object.keys(assets.audio)) {
        registerAudio(k, assets.audio[k]);
      }
    }

    // 加载完成 → 直接进入选角场景（无中转页）
    loadingEl.classList.add('hidden');
    setScene(new CharacterSelectScene());
    requestAnimationFrame(loop);

    // BGM 在首次用户交互时启动（浏览器自动播放策略）
    const firstInteract = () => {
      if (bgmInstance) return;
      document.removeEventListener('pointerdown', firstInteract);
      document.removeEventListener('keydown', firstInteract);
      bgmInstance = play('bgm', { volume: 0.35, loop: true });
      window.__bgm = bgmInstance;
    };
    document.addEventListener('pointerdown', firstInteract);
    document.addEventListener('keydown', firstInteract);

    // M 键静音 / 取消静音 BGM
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyM' && bgmInstance) {
        bgmInstance.muted = !bgmInstance.muted;
      }
    });

    // 全局 F 键切换全屏
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyF') {
        if (document.fullscreenElement) exitFullscreen();
        else requestFullscreen();
      }
    });
  } catch (e) {
    detailEl.textContent = 'LOAD FAILED: ' + e.message;
    detailEl.style.color = '#ff5577';
    console.error(e);
  }
}

let lastT = performance.now();
function loop(now) {
  let dt = (now - lastT) / 1000;
  if (dt > 0.1) dt = 0.1; // 防止 tab 切换导致大跳
  lastT = now;

  // 切换场景（如果有 pending）
  applyPending();

  sceneUpdate(dt);
  beginFrame();
  sceneDraw(getCtx());

  Input.endFrame();
  requestAnimationFrame(loop);
}

// 暴露调试接口（仅用于本地测试，发布无副作用）
if (typeof window !== 'undefined') {
  window.__game = {
    get scene() { return getCurrent(); },
    setScene,
    fillEnergy() { const s = getCurrent(); if (s && s.player) s.player.energy = 100; },
    addPowerup(t) { const s = getCurrent(); if (s && s.player) s.player.applyPowerup(t); },
    god() { const s = getCurrent(); if (s && s.player) s.player.invul = 9999; },
  };
}

boot();

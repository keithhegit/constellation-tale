// 资源加载器：从 manifest.json 加载所有图片、音频，并回报进度。

import { manifestUrl, resolveAssetUrl } from '../config.js';

let assets = null;

export function getAssets() {
  if (!assets) throw new Error('assets not loaded yet');
  return assets;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(new Error('image load failed: ' + src));
    img.src = src;
  });
}

function loadAudio(src) {
  return new Promise((resolve, reject) => {
    const a = new Audio();
    a.preload = 'auto';
    let done = false;
    const onok = () => { if (!done) { done = true; resolve(a); } };
    a.addEventListener('canplaythrough', onok, { once: true });
    a.addEventListener('loadeddata', onok, { once: true });
    a.addEventListener('error', () => reject(new Error('audio load failed: ' + src)), { once: true });
    a.src = src;
    a.load();
    // 兜底：3 秒后没就绪也算 ok（避免某些浏览器不触发 canplaythrough）
    setTimeout(onok, 4000);
  });
}

/**
 * 加载所有资源
 * onProgress(loaded, total, currentSrc)
 */
export async function loadAll(onProgress) {
  const manifest = await fetch(manifestUrl).then(r => {
    if (!r.ok) throw new Error(`manifest load failed: ${r.status}`);
    return r.json();
  });

  // 把 manifest 平铺成 [{ key, src, type }] 列表，同时构造目标结构
  const tasks = [];
  const out = {
    characters: {},
    ships: {},
    bosses: {},
    enemies: [],
    bullets: {},
    powerups: {},
    animations: { intro_h1: [], ult_h1: [], ult_h1_ship: [] },
    audio: {},
  };

  // images
  for (const k of Object.keys(manifest.images.characters)) {
    const src = manifest.images.characters[k];
    tasks.push({ src: resolveAssetUrl(src), type: 'img', set: (img) => out.characters[k] = img });
  }
  for (const k of Object.keys(manifest.images.ships)) {
    const src = manifest.images.ships[k];
    tasks.push({ src: resolveAssetUrl(src), type: 'img', set: (img) => out.ships[k] = img });
  }
  for (const k of Object.keys(manifest.images.bosses)) {
    const src = manifest.images.bosses[k];
    tasks.push({ src: resolveAssetUrl(src), type: 'img', set: (img) => out.bosses[k] = img });
  }
  manifest.images.enemies.forEach((src, i) => {
    tasks.push({ src: resolveAssetUrl(src), type: 'img', set: (img) => out.enemies[i] = img });
  });
  manifest.images.bullets.forEach((src) => {
    const name = src.split('/').pop().replace('.png', ''); // shuttle_purple
    tasks.push({ src: resolveAssetUrl(src), type: 'img', set: (img) => out.bullets[name] = img });
  });
  for (const k of Object.keys(manifest.images.powerups)) {
    const src = manifest.images.powerups[k];
    tasks.push({ src: resolveAssetUrl(src), type: 'img', set: (img) => out.powerups[k] = img });
  }
  // animations
  for (const animKey of Object.keys(manifest.animations)) {
    const frames = manifest.animations[animKey];
    frames.forEach((src, i) => {
      tasks.push({ src: resolveAssetUrl(src), type: 'img', set: (img) => out.animations[animKey][i] = img });
    });
  }
  // audio
  for (const k of Object.keys(manifest.audio)) {
    const src = manifest.audio[k];
    tasks.push({ src: resolveAssetUrl(src), type: 'audio', set: (a) => out.audio[k] = a });
  }

  const total = tasks.length;
  let loaded = 0;
  onProgress && onProgress(0, total, 'starting');

  // 并发限制：浏览器自动会 queue，但我们用 batch 控制并发，避免太多 Promise 一次性创建
  const CONCURRENCY = 16;
  let cursor = 0;

  async function worker() {
    while (cursor < tasks.length) {
      const idx = cursor++;
      const t = tasks[idx];
      try {
        const obj = t.type === 'img' ? await loadImage(t.src) : await loadAudio(t.src);
        t.set(obj);
      } catch (e) {
        console.warn(e);
      }
      loaded++;
      onProgress && onProgress(loaded, total, t.src);
    }
  }
  const workers = Array.from({ length: CONCURRENCY }, () => worker());
  await Promise.all(workers);

  assets = out;
  return out;
}

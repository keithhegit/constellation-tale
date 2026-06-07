const runtimeConfig = globalThis.ASTRAL_WINGS_CONFIG || {};

function trimSlashes(value) {
  return String(value || '').replace(/\/+$/, '');
}

const assetBaseUrl = trimSlashes(runtimeConfig.assetBaseUrl);

export function resolveAssetUrl(path) {
  if (/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(path) || String(path).startsWith('data:')) {
    return path;
  }
  if (!assetBaseUrl) return path;
  return `${assetBaseUrl}/${String(path).replace(/^\/+/, '')}`;
}

export const manifestUrl = resolveAssetUrl('assets/manifest.json');

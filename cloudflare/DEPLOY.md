# Cloudflare deployment

This game is a static HTML5 Canvas app. Cloudflare Pages is enough for the current repository. Workers and R2 are optional when you want to host large assets on a separate bucket/domain.

## Option A: Pages only

Use this first. It deploys `web/` as a static site and includes all assets.

Dashboard settings:

- Framework preset: `None`
- Build command: empty
- Build output directory: `web`
- Root directory: repository root

Wrangler alternative:

```powershell
npx wrangler@latest pages deploy web --project-name astral-wings
```

Keep [web/config.js](../web/config.js) as:

```js
window.ASTRAL_WINGS_CONFIG = {
  assetBaseUrl: ''
};
```

## Option B: Pages + R2 assets + Worker

Use this if you want the Pages site to load images/audio from R2.

1. Create an R2 bucket:

```powershell
npx wrangler@latest r2 bucket create astral-wings-assets
```

2. Upload assets with the required `assets/...` key prefix:

```powershell
.\scripts\upload-r2-assets.ps1 -Bucket astral-wings-assets
```

3. Copy the Worker config example and edit names/routes if needed:

```powershell
Copy-Item cloudflare\r2-assets-worker.wrangler.toml.example cloudflare\r2-assets-worker.wrangler.toml
```

4. Deploy the R2 asset Worker:

```powershell
npx wrangler@latest deploy -c cloudflare\r2-assets-worker.wrangler.toml
```

5. Put the Worker behind a route or custom domain such as `https://assets.example.com/`.

6. Update [web/config.js](../web/config.js):

```js
window.ASTRAL_WINGS_CONFIG = {
  assetBaseUrl: 'https://assets.example.com/'
};
```

7. Deploy Pages as in Option A.

The Worker serves keys like `assets/manifest.json`, `assets/audio/bgm.mp3`, and `assets/animations/intro_h1/frame_000.webp`. It also adds CORS headers so the Pages domain can fetch and draw the assets.

## Public R2 without Worker

You can skip the Worker if you expose the bucket through an R2 public/custom domain. In that case, set `assetBaseUrl` to that domain and configure R2 CORS to allow `GET` and `HEAD` from your Pages domain.

## Files added for Cloudflare

- [wrangler.toml](../wrangler.toml): Pages output directory config.
- [web/_headers](../web/_headers): Pages cache/security headers.
- [web/config.js](../web/config.js): runtime asset host switch.
- [cloudflare/r2-assets-worker.js](./r2-assets-worker.js): optional R2 asset Worker.
- [scripts/upload-r2-assets.ps1](../scripts/upload-r2-assets.ps1): bulk R2 upload helper.

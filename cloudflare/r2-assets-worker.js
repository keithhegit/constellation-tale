const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Range, If-None-Match, If-Modified-Since',
  'Access-Control-Max-Age': '86400'
};

function withCors(headers) {
  for (const [key, value] of Object.entries(CORS_HEADERS)) {
    headers.set(key, value);
  }
  return headers;
}

function cacheControlFor(key) {
  if (key === 'assets/manifest.json') return 'public, max-age=60, must-revalidate';
  return 'public, max-age=31536000, immutable';
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', {
        status: 405,
        headers: { Allow: 'GET, HEAD, OPTIONS', ...CORS_HEADERS }
      });
    }

    const url = new URL(request.url);
    const key = decodeURIComponent(url.pathname.replace(/^\/+/, ''));

    if (!key || key.includes('..')) {
      return new Response('Not Found', { status: 404, headers: CORS_HEADERS });
    }

    const object = await env.ASSETS_BUCKET.get(key);

    if (object === null) {
      return new Response('Not Found', { status: 404, headers: CORS_HEADERS });
    }

    const headers = withCors(new Headers());
    object.writeHttpMetadata(headers);
    headers.set('ETag', object.httpEtag);
    headers.set('Cache-Control', cacheControlFor(key));

    return new Response(request.method === 'HEAD' ? null : object.body, {
      status: 200,
      headers
    });
  }
};

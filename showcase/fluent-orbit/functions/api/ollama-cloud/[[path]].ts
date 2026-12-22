const UPSTREAM_ORIGIN = 'https://ollama.com';

const ALLOWED_PATHS = new Set([
  '/api/tags',
  '/api/chat',
  '/api/generate',
  '/v1/models',
  '/v1/chat/completions',
]);

const ALLOWED_METHODS = new Set(['GET', 'POST', 'HEAD', 'OPTIONS']);

interface PagesContext {
  request: Request;
  params: { path?: string | string[] };
}

function jsonResponse(body: Record<string, unknown>, status: number, extraHeaders?: HeadersInit): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

function resolveSubpath(pathParam?: string | string[]): string {
  if (!pathParam) return '/';
  const joined = Array.isArray(pathParam) ? pathParam.join('/') : pathParam;
  return `/${joined.replace(/^\/+/, '').replace(/\/+$/, '')}`;
}

function buildForwardHeaders(sourceHeaders: Headers): Headers {
  const out = new Headers();
  const auth = sourceHeaders.get('authorization');
  if (auth) out.set('Authorization', auth);
  const contentType = sourceHeaders.get('content-type');
  if (contentType) out.set('Content-Type', contentType);
  const accept = sourceHeaders.get('accept');
  if (accept) out.set('Accept', accept);
  return out;
}

export async function onRequest(context: PagesContext): Promise<Response> {
  const { request, params } = context;
  const method = request.method.toUpperCase();

  if (!ALLOWED_METHODS.has(method)) {
    return jsonResponse(
      { error: 'Method not allowed' },
      405,
      { Allow: 'GET, POST, HEAD, OPTIONS' }
    );
  }

  if (method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        Allow: 'GET, POST, HEAD, OPTIONS',
        'Cache-Control': 'no-store',
      },
    });
  }

  const subpath = resolveSubpath(params?.path);
  if (subpath.includes('..') || !ALLOWED_PATHS.has(subpath)) {
    return jsonResponse(
      { error: 'Disallowed upstream path', subpath },
      403
    );
  }

  const reqUrl = new URL(request.url);
  const upstreamUrl = `${UPSTREAM_ORIGIN}${subpath}${reqUrl.search}`;

  try {
    const upstreamRes = await fetch(upstreamUrl, {
      method,
      headers: buildForwardHeaders(request.headers),
      body: method === 'POST' ? request.body : undefined,
    });

    const responseHeaders = new Headers();
    const ct = upstreamRes.headers.get('content-type');
    if (ct) responseHeaders.set('Content-Type', ct);
    responseHeaders.set('Cache-Control', 'no-store');
    responseHeaders.set('X-Content-Type-Options', 'nosniff');

    return new Response(method === 'HEAD' ? null : upstreamRes.body, {
      status: upstreamRes.status,
      headers: responseHeaders,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upstream request failed';
    return jsonResponse({ error: 'Upstream proxy error', detail: message }, 502);
  }
}

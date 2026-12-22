const UPSTREAM_ORIGIN = 'https://ollama.com';

const ALLOWED_PATHS = new Set([
  '/api/tags',
  '/api/chat',
  '/api/generate',
  '/v1/models',
  '/v1/chat/completions',
]);

const ALLOWED_METHODS = new Set(['GET', 'POST', 'HEAD', 'OPTIONS']);

function extractSubpath(reqUrl: string, pathParam?: string | string[]): string {
  if (pathParam !== undefined) {
    const joined = Array.isArray(pathParam) ? pathParam.join('/') : pathParam;
    return `/${joined.replace(/^\/+/, '').replace(/\/+$/, '')}`;
  }
  const url = new URL(reqUrl, 'http://localhost');
  const trimmed = url.pathname.replace(/^\/api\/ollama-cloud/, '');
  return `/${trimmed.replace(/^\/+/, '').replace(/\/+$/, '')}`;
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

export async function handleOllamaProxy(request: Request, pathParam?: string | string[]): Promise<Response> {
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

  const subpath = extractSubpath(request.url, pathParam);
  if (subpath.includes('..') || !ALLOWED_PATHS.has(subpath)) {
    return jsonResponse(
      { error: 'Disallowed upstream path', subpath },
      403
    );
  }

  const reqUrl = new URL(request.url, 'http://localhost');
  const upstreamUrl = `${UPSTREAM_ORIGIN}${subpath}${reqUrl.search}`;

  try {
    const upstreamRes = await fetch(upstreamUrl, {
      method,
      headers: buildForwardHeaders(request.headers),
      body: method === 'POST' ? request.body : undefined,
      // @ts-expect-error -- duplex is required by Node fetch for streamed bodies
      duplex: method === 'POST' ? 'half' : undefined,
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

export const GET = (request: Request) => handleOllamaProxy(request);
export const POST = (request: Request) => handleOllamaProxy(request);
export const HEAD = (request: Request) => handleOllamaProxy(request);
export const OPTIONS = (request: Request) => handleOllamaProxy(request);

// Node serverless compatibility (Vercel req/res)
type NodeReq = {
  method?: string;
  url?: string;
  query?: { path?: string | string[] };
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
};

type NodeRes = {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(chunk?: Uint8Array | string): void;
};

export default async function handler(req: NodeReq, res: NodeRes): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();
  if (!ALLOWED_METHODS.has(method)) {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET, POST, HEAD, OPTIONS');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }
  if (method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Allow', 'GET, POST, HEAD, OPTIONS');
    res.setHeader('Cache-Control', 'no-store');
    res.end();
    return;
  }

  const headers = new Headers();
  if (req.headers) {
    for (const key of ['authorization', 'content-type', 'accept']) {
      const val = req.headers[key];
      if (typeof val === 'string' && val) headers.set(key, val);
      else if (Array.isArray(val) && val[0]) headers.set(key, val[0]);
    }
  }

  const rawBody =
    method === 'POST' && req.body !== undefined
      ? typeof req.body === 'string'
        ? req.body
        : JSON.stringify(req.body)
      : undefined;

  const syntheticUrl = `http://localhost${req.url || '/api/ollama-cloud'}`;
  const webReq = new Request(syntheticUrl, { method, headers, body: rawBody });
  const webRes = await handleOllamaProxy(webReq, req.query?.path);

  res.statusCode = webRes.status;
  webRes.headers.forEach((value, key) => res.setHeader(key, value));
  if (method === 'HEAD') {
    res.end();
    return;
  }
  const buf = new Uint8Array(await webRes.arrayBuffer());
  res.end(buf);
}

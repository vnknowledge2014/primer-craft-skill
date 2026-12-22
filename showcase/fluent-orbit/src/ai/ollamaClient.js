/**
 * Multi-mode client for Ollama Local, same-origin BYOK Cloud Proxy, OpenAI-compatible gateways,
 * and Offline fallback. Streams NDJSON and SSE cleanly and retries once without tools on HTTP 400.
 * Zero secrets are hardcoded or logged.
 */

export const DEFAULT_AI_CONFIG = {
  providerMode: 'ollama-local',
  baseUrl: 'http://127.0.0.1:11434',
  model: 'gemma4:31b-cloud',
  apiKey: '',
  temperature: 0.25,
  style: 'ste100',
};

const DEFAULT_LOCAL_URL = 'http://127.0.0.1:11434';
const DEFAULT_CLOUD_PROXY = '/api/ollama-cloud';

/**
 * Normalize the base URL according to providerMode.
 * Accepts either a full config object or a baseUrl string.
 * @param {Partial<typeof DEFAULT_AI_CONFIG> | string} cfgOrUrl
 * @returns {string}
 */
export function normalizeBaseUrl(cfgOrUrl) {
  const cfg =
    typeof cfgOrUrl === 'string'
      ? { ...DEFAULT_AI_CONFIG, baseUrl: cfgOrUrl }
      : { ...DEFAULT_AI_CONFIG, ...(cfgOrUrl || {}) };

  const mode = cfg.providerMode || 'ollama-local';
  if (mode === 'offline') return '';

  const raw = String(cfg.baseUrl || '').trim();
  if (mode === 'ollama-cloud') {
    if (!raw || /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/i.test(raw)) {
      return DEFAULT_CLOUD_PROXY;
    }
    return stripTrailingSlashes(validateEndpointUrl(raw, true));
  }

  if (!raw) return DEFAULT_LOCAL_URL;
  return stripTrailingSlashes(validateEndpointUrl(raw, false));
}

/**
 * Return concise OS-specific CORS and proxy setup hints in EN or VI.
 * @param {'en' | 'vi'} [locale='en']
 * @returns {string}
 */
export function buildCorsHint(locale = 'en') {
  if (locale === 'vi') {
    return [
      'Hướng dẫn kết nối Ollama (CORS / Proxy):',
      '• macOS: launchctl setenv OLLAMA_ORIGINS "*" rồi khởi động lại ứng dụng Ollama.',
      '• Linux: sudo systemctl edit ollama -> thêm Environment="OLLAMA_ORIGINS=*" -> sudo systemctl restart ollama.',
      '• Windows (PowerShell): $env:OLLAMA_ORIGINS="*"; ollama serve',
      '• Static host (BYOK Cloud): Triển khai route proxy /api/ollama-cloud/* (Vercel/Cloudflare Pages) thay vì gọi thẳng API key từ trình duyệt.',
      '• Hoặc chuyển chế độ sang Offline để tiếp tục học không cần máy chủ AI.',
    ].join('\n');
  }
  return [
    'Ollama connection hint (CORS / Proxy):',
    '• macOS: run `launchctl setenv OLLAMA_ORIGINS "*"` and restart the Ollama app.',
    '• Linux: run `sudo systemctl edit ollama`, set `Environment="OLLAMA_ORIGINS=*"`, then restart ollama.',
    '• Windows (PowerShell): run `$env:OLLAMA_ORIGINS="*"; ollama serve`.',
    '• Static host (BYOK Cloud): deploy the `/api/ollama-cloud/*` allowlisted proxy route (Vercel/Cloudflare Pages).',
    '• You can also switch to Offline mode and keep studying with local tools.',
  ].join('\n');
}

/**
 * Test connectivity and list available models without exposing API keys.
 * @param {Partial<typeof DEFAULT_AI_CONFIG>} cfg
 * @param {'en' | 'vi'} [locale='en']
 * @param {typeof fetch} [fetchImpl]
 * @returns {Promise<{ ok: boolean, mode: string, models: string[], latencyMs: number, message: string, errorKind?: string, corsHint?: string }>}
 */
export async function testConnection(cfg, locale = 'en', fetchImpl = globalThis.fetch) {
  const merged = { ...DEFAULT_AI_CONFIG, ...(cfg || {}) };
  const mode = merged.providerMode || 'ollama-local';

  if (mode === 'offline') {
    return {
      ok: true,
      mode: 'offline',
      models: [],
      latencyMs: 0,
      message:
        locale === 'vi'
          ? 'Chế độ Offline sẵn sàng: tìm 21 sách, chấm điểm nháp, quản lý PARA và thẻ SM-2.'
          : 'Offline mode ready: 21-book search, draft grading, PARA sorting, and SM-2 cards.',
    };
  }

  let baseUrl = '';
  try {
    baseUrl = normalizeBaseUrl(merged);
  } catch (err) {
    return {
      ok: false,
      mode,
      models: [],
      latencyMs: 0,
      errorKind: 'invalid-url',
      message: err?.message || 'Invalid base URL.',
      corsHint: buildCorsHint(locale),
    };
  }

  const endpoint =
    mode === 'openai-compat'
      ? buildOpenAiEndpoint(baseUrl, '/models')
      : `${baseUrl}/api/tags`;

  const startedAt = Date.now();
  try {
    const res = await fetchImpl(endpoint, {
      method: 'GET',
      headers: buildHeaders(merged, false),
    });
    const latencyMs = Date.now() - startedAt;
    const text = await res.text();
    const contentType = res.headers?.get?.('content-type') || '';

    if (looksLikeHtmlFallback(contentType, text)) {
      return {
        ok: false,
        mode,
        models: [],
        latencyMs,
        errorKind: 'proxy-html',
        message:
          locale === 'vi'
            ? `Proxy ${endpoint} trả về HTML thay vì JSON (có thể đang chạy static host chưa có /api/ollama-cloud).`
            : `Proxy ${endpoint} returned HTML instead of JSON (static host may lack /api/ollama-cloud).`,
        corsHint: buildCorsHint(locale),
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        mode,
        models: [],
        latencyMs,
        errorKind: `http-${res.status}`,
        message:
          locale === 'vi'
            ? `Máy chủ trả về HTTP ${res.status}. Kiểm tra URL, model hoặc khóa API.`
            : `Server returned HTTP ${res.status}. Check the URL, model, or API key.`,
        corsHint: res.status === 403 || res.status === 0 ? buildCorsHint(locale) : undefined,
      };
    }

    const parsed = safeJsonParse(text);
    const models = extractModelNames(parsed, mode);
    const hasConfigured =
      !merged.model || models.length === 0 || models.includes(merged.model);
    const msg =
      locale === 'vi'
        ? hasConfigured
          ? `Kết nối thành công (${models.length} model, ${latencyMs}ms).`
          : `Kết nối thành công (${models.length} model, ${latencyMs}ms). Không thấy "${merged.model}" trong danh sách.`
        : hasConfigured
          ? `Connected (${models.length} model${models.length === 1 ? '' : 's'}, ${latencyMs}ms).`
          : `Connected (${models.length} models, ${latencyMs}ms). "${merged.model}" was not listed.`;

    return {
      ok: true,
      mode,
      models,
      latencyMs,
      message: msg,
    };
  } catch (err) {
    return {
      ok: false,
      mode,
      models: [],
      latencyMs: Date.now() - startedAt,
      errorKind: 'cors-or-network',
      message:
        locale === 'vi'
          ? `Không thể kết nối ${endpoint}: ${sanitizeErrorText(err, merged.apiKey)}`
          : `Cannot reach ${endpoint}: ${sanitizeErrorText(err, merged.apiKey)}`,
      corsHint: buildCorsHint(locale),
    };
  }
}

/**
 * Execute a streaming chat completion across Ollama Local, BYOK Cloud Proxy, or OpenAI-compat.
 * Automatically retries once without `tools` if the endpoint returns HTTP 400.
 *
 * @param {Partial<typeof DEFAULT_AI_CONFIG>} cfg
 * @param {Array<Record<string, any>>} messages
 * @param {Array<Record<string, any>> | null | undefined} tools
 * @param {(delta: string) => void} [onToken]
 * @param {AbortSignal} [signal]
 * @param {typeof fetch} [fetchImpl]
 * @returns {Promise<{ content: string, toolCalls: Array<{ id: string, name: string, args: Record<string, any> }>, usedTools: boolean, mode: string, rawModel: string }>}
 */
export async function chatCompletion(
  cfg,
  messages,
  tools,
  onToken,
  signal,
  fetchImpl = globalThis.fetch
) {
  const merged = { ...DEFAULT_AI_CONFIG, ...(cfg || {}) };
  const mode = merged.providerMode || 'ollama-local';

  if (mode === 'offline') {
    throw createTypedError('Offline mode active.', 'OFFLINE_MODE');
  }

  const baseUrl = normalizeBaseUrl(merged);
  const endpoint =
    mode === 'openai-compat'
      ? buildOpenAiEndpoint(baseUrl, '/chat/completions')
      : `${baseUrl}/api/chat`;

  const hasTools = Array.isArray(tools) && tools.length > 0;
  let usedTools = hasTools;

  let res = await sendChatRequest({
    fetchImpl,
    endpoint,
    cfg: merged,
    mode,
    messages,
    tools: hasTools ? tools : undefined,
    signal,
  });

  // Auto-retry once without tools when a local model rejects tool schemas with HTTP 400.
  if (res.status === 400 && hasTools) {
    usedTools = false;
    res = await sendChatRequest({
      fetchImpl,
      endpoint,
      cfg: merged,
      mode,
      messages,
      tools: undefined,
      signal,
    });
  }

  const contentType = res.headers?.get?.('content-type') || '';

  if (!res.ok) {
    const errText = await safeReadText(res);
    if (looksLikeHtmlFallback(contentType, errText)) {
      throw createTypedError(
        `Proxy ${endpoint} returned HTML instead of JSON.`,
        'PROXY_HTML',
        buildCorsHint('en')
      );
    }
    throw createTypedError(
      `HTTP ${res.status} from ${mode}: ${sanitizeErrorText(errText, merged.apiKey).slice(0, 240)}`,
      `HTTP_${res.status}`,
      res.status === 403 ? buildCorsHint('en') : undefined
    );
  }

  if (contentType.toLowerCase().includes('text/html')) {
    throw createTypedError(
      `Proxy ${endpoint} returned HTML instead of a model stream.`,
      'PROXY_HTML',
      buildCorsHint('en')
    );
  }

  const parsed =
    res.body && typeof res.body.getReader === 'function'
      ? await readStreamResponse(res, mode, onToken, merged.apiKey)
      : await readBufferedResponse(res, mode, onToken, merged.apiKey);

  return {
    content: parsed.content,
    toolCalls: parsed.toolCalls,
    usedTools,
    mode,
    rawModel: parsed.model || merged.model,
  };
}

async function sendChatRequest({ fetchImpl, endpoint, cfg, mode, messages, tools, signal }) {
  const temperature = clampTemperature(cfg.temperature);
  const body =
    mode === 'openai-compat'
      ? {
          model: cfg.model,
          messages,
          stream: true,
          temperature,
          ...(tools ? { tools, tool_choice: 'auto' } : {}),
        }
      : {
          model: cfg.model,
          messages,
          stream: true,
          options: { temperature },
          ...(tools ? { tools } : {}),
        };

  try {
    return await fetchImpl(endpoint, {
      method: 'POST',
      headers: buildHeaders(cfg, true),
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError' || signal?.aborted) {
      throw err;
    }
    throw createTypedError(
      `Network/CORS error reaching ${endpoint}: ${sanitizeErrorText(err, cfg.apiKey)}`,
      'NETWORK_OR_CORS',
      buildCorsHint('en')
    );
  }
}

async function readStreamResponse(res, mode, onToken, apiKey) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let content = '';
  let model = '';
  const openAiToolMap = new Map();
  const ollamaToolCalls = [];
  let checkedHtml = false;

  const processLine = (rawLine) => {
    const line = rawLine.trim();
    if (!line) return;

    if (!checkedHtml) {
      checkedHtml = true;
      if (looksLikeHtmlFallback('', line)) {
        throw createTypedError(
          'Endpoint returned HTML instead of NDJSON/SSE stream.',
          'PROXY_HTML',
          buildCorsHint('en')
        );
      }
    }

    const payload = line.startsWith('data:') ? line.slice(5).trim() : line;
    if (!payload || payload === '[DONE]') return;

    const chunk = safeJsonParse(payload);
    if (!chunk) return;
    if (chunk.error) {
      const msg = typeof chunk.error === 'string' ? chunk.error : chunk.error.message || 'Model error';
      throw createTypedError(sanitizeErrorText(msg, apiKey), 'MODEL_ERROR');
    }
    if (chunk.model) model = chunk.model;

    // OpenAI SSE delta shape
    const choice = chunk.choices?.[0];
    if (choice) {
      const deltaText = choice.delta?.content ?? choice.message?.content ?? '';
      if (deltaText) {
        content += deltaText;
        if (typeof onToken === 'function') onToken(deltaText);
      }
      const deltaTools = choice.delta?.tool_calls ?? choice.message?.tool_calls;
      if (Array.isArray(deltaTools)) {
        mergeOpenAiToolCalls(openAiToolMap, deltaTools);
      }
      return;
    }

    // Ollama NDJSON /api/chat shape
    if (chunk.message) {
      const deltaText = chunk.message.content || '';
      if (deltaText) {
        content += deltaText;
        if (typeof onToken === 'function') onToken(deltaText);
      }
      if (Array.isArray(chunk.message.tool_calls)) {
        for (const tc of chunk.message.tool_calls) {
          ollamaToolCalls.push(normalizeToolCall(tc, ollamaToolCalls.length));
        }
      }
      return;
    }

    // Fallback Ollama /api/generate shape
    if (typeof chunk.response === 'string' && chunk.response) {
      content += chunk.response;
      if (typeof onToken === 'function') onToken(chunk.response);
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      processLine(line);
    }
  }
  buffer += decoder.decode();
  if (buffer.trim()) {
    for (const line of buffer.split(/\r?\n/)) {
      processLine(line);
    }
  }

  const toolCalls =
    mode === 'openai-compat' && openAiToolMap.size > 0
      ? [...openAiToolMap.values()].map((tc, i) => normalizeToolCall(tc, i))
      : ollamaToolCalls.length > 0
        ? ollamaToolCalls
        : [...openAiToolMap.values()].map((tc, i) => normalizeToolCall(tc, i));

  return { content, toolCalls, model };
}

async function readBufferedResponse(res, _mode, onToken, apiKey) {
  const raw = await safeReadText(res);
  if (looksLikeHtmlFallback('', raw)) {
    throw createTypedError(
      'Endpoint returned HTML instead of JSON.',
      'PROXY_HTML',
      buildCorsHint('en')
    );
  }

  // Some mocks/proxies return full JSON; others return raw NDJSON/SSE text.
  const direct = safeJsonParse(raw);
  if (direct && (direct.choices || direct.message || direct.response)) {
    const msg = direct.choices?.[0]?.message || direct.message || {};
    const content = msg.content || direct.response || '';
    if (content && typeof onToken === 'function') onToken(content);
    const rawCalls = Array.isArray(msg.tool_calls) ? msg.tool_calls : [];
    return {
      content,
      toolCalls: rawCalls.map((tc, i) => normalizeToolCall(tc, i)),
      model: direct.model || '',
    };
  }

  let content = '';
  let model = '';
  const openAiToolMap = new Map();
  const ollamaToolCalls = [];
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const payload = trimmed.startsWith('data:') ? trimmed.slice(5).trim() : trimmed;
    if (!payload || payload === '[DONE]') continue;
    const chunk = safeJsonParse(payload);
    if (!chunk) continue;
    if (chunk.error) {
      throw createTypedError(sanitizeErrorText(chunk.error, apiKey), 'MODEL_ERROR');
    }
    if (chunk.model) model = chunk.model;
    const choice = chunk.choices?.[0];
    if (choice) {
      const deltaText = choice.delta?.content ?? choice.message?.content ?? '';
      if (deltaText) {
        content += deltaText;
        if (typeof onToken === 'function') onToken(deltaText);
      }
      if (Array.isArray(choice.delta?.tool_calls)) {
        mergeOpenAiToolCalls(openAiToolMap, choice.delta.tool_calls);
      } else if (Array.isArray(choice.message?.tool_calls)) {
        mergeOpenAiToolCalls(openAiToolMap, choice.message.tool_calls);
      }
    } else if (chunk.message) {
      const deltaText = chunk.message.content || '';
      if (deltaText) {
        content += deltaText;
        if (typeof onToken === 'function') onToken(deltaText);
      }
      if (Array.isArray(chunk.message.tool_calls)) {
        for (const tc of chunk.message.tool_calls) {
          ollamaToolCalls.push(normalizeToolCall(tc, ollamaToolCalls.length));
        }
      }
    }
  }
  const toolCalls =
    ollamaToolCalls.length > 0
      ? ollamaToolCalls
      : [...openAiToolMap.values()].map((tc, i) => normalizeToolCall(tc, i));
  return { content, toolCalls, model };
}

function mergeOpenAiToolCalls(targetMap, deltas) {
  for (let i = 0; i < deltas.length; i += 1) {
    const delta = deltas[i];
    const idx = Number.isInteger(delta.index) ? delta.index : i;
    const existing = targetMap.get(idx) || {
      id: delta.id || `call_${idx + 1}`,
      function: { name: '', arguments: '' },
    };
    if (delta.id) existing.id = delta.id;
    if (delta.function?.name) {
      existing.function.name += delta.function.name;
    }
    if (delta.function?.arguments !== undefined) {
      if (typeof delta.function.arguments === 'string') {
        existing.function.arguments += delta.function.arguments;
      } else {
        existing.function.arguments = delta.function.arguments;
      }
    }
    targetMap.set(idx, existing);
  }
}

function normalizeToolCall(tc, idx) {
  const fn = tc?.function || tc || {};
  const name = String(fn.name || '').trim();
  let args = fn.arguments ?? fn.args ?? {};
  if (typeof args === 'string') {
    args = safeJsonParse(args) || {};
  }
  if (!args || typeof args !== 'object' || Array.isArray(args)) {
    args = {};
  }
  return {
    id: String(tc?.id || `call_${idx + 1}`),
    name,
    args,
  };
}

function buildHeaders(cfg, isPost) {
  const headers = {
    Accept: isPost ? 'application/x-ndjson, text/event-stream, application/json' : 'application/json',
  };
  if (isPost) headers['Content-Type'] = 'application/json';
  const key = String(cfg.apiKey || '').trim();
  if (key) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

function buildOpenAiEndpoint(baseUrl, suffix) {
  if (/\/v1$/i.test(baseUrl)) return `${baseUrl}${suffix}`;
  return `${baseUrl}/v1${suffix}`;
}

function extractModelNames(parsed, mode) {
  if (!parsed || typeof parsed !== 'object') return [];
  if (mode === 'openai-compat' && Array.isArray(parsed.data)) {
    return parsed.data.map((m) => String(m?.id || '')).filter(Boolean);
  }
  if (Array.isArray(parsed.models)) {
    return parsed.models.map((m) => String(m?.name || m?.model || '')).filter(Boolean);
  }
  if (Array.isArray(parsed.data)) {
    return parsed.data.map((m) => String(m?.id || m?.name || '')).filter(Boolean);
  }
  return [];
}

function looksLikeHtmlFallback(contentType, body) {
  if (String(contentType || '').toLowerCase().includes('text/html')) return true;
  const trimmed = String(body || '').trimStart().slice(0, 120).toLowerCase();
  return trimmed.startsWith('<!doctype html') || trimmed.startsWith('<html');
}

function validateEndpointUrl(raw, allowRelative) {
  if (allowRelative && raw.startsWith('/') && !raw.startsWith('//')) {
    return raw;
  }
  const parsed = new URL(raw);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are supported.');
  }
  return parsed.toString();
}

function stripTrailingSlashes(url) {
  return url.replace(/\/+$/, '');
}

function clampTemperature(raw) {
  const num = Number(raw);
  if (!Number.isFinite(num)) return DEFAULT_AI_CONFIG.temperature;
  return Math.min(1.5, Math.max(0, num));
}

function safeJsonParse(text) {
  if (typeof text !== 'string') return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function safeReadText(res) {
  try {
    return await res.text();
  } catch {
    return '';
  }
}

function sanitizeErrorText(err, apiKey) {
  let msg = typeof err === 'string' ? err : err?.message || 'Request failed';
  const secret = String(apiKey || '').trim();
  if (secret && secret.length >= 6) {
    msg = msg.split(secret).join('[redacted]');
  }
  return msg;
}

function createTypedError(message, code, corsHint) {
  const err = new Error(message);
  err.code = code;
  if (corsHint) err.corsHint = corsHint;
  return err;
}

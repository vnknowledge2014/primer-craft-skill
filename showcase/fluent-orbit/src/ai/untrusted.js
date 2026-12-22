/**
 * Token budgeting and untrusted-data firewall helpers for the local-first AI tutor.
 * Zero DOM or external dependencies.
 */

const CHARS_PER_TOKEN = 3.8;
const MIN_BUDGET = 64;
const MAX_BUDGET = 8000;

/**
 * Estimate token count for a string or JSON-serializable payload.
 * @param {unknown} payload
 * @returns {number}
 */
export function estimateTokens(payload) {
  if (payload == null) return 0;
  const text = typeof payload === 'string' ? payload : safeStringify(payload);
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / CHARS_PER_TOKEN));
}

/**
 * Clamp a requested token budget into a safe positive integer range.
 * @param {unknown} raw
 * @param {number} [fallback=600]
 * @returns {number}
 */
export function clampTokenBudget(raw, fallback = 600) {
  const safeFallback =
    Number.isFinite(Number(fallback)) && Number(fallback) > 0
      ? Math.min(MAX_BUDGET, Math.max(MIN_BUDGET, Math.floor(Number(fallback))))
      : 600;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return safeFallback;
  return Math.min(MAX_BUDGET, Math.max(MIN_BUDGET, Math.floor(parsed)));
}

/**
 * Trim an array of items (or a single string) so estimated tokens stay within budget.
 * Preserves the input container shape: array -> array, string -> string.
 * @template T
 * @param {T[] | string} items
 * @param {number} budgetTokens
 * @returns {T[] | string}
 */
export function trimToTokenBudget(items, budgetTokens) {
  const budget = clampTokenBudget(budgetTokens, 600);

  if (typeof items === 'string') {
    if (estimateTokens(items) <= budget) return items;
    const maxChars = Math.max(16, Math.floor(budget * CHARS_PER_TOKEN) - 1);
    return `${items.slice(0, maxChars).trimEnd()}…`;
  }

  if (!Array.isArray(items)) {
    const serialized = safeStringify(items);
    if (estimateTokens(serialized) <= budget) return items;
    const maxChars = Math.max(16, Math.floor(budget * CHARS_PER_TOKEN) - 1);
    return `${serialized.slice(0, maxChars).trimEnd()}…`;
  }

  const kept = [];
  let used = 0;

  for (const item of items) {
    const cost = estimateTokens(item);
    if (kept.length === 0 && cost > budget) {
      if (typeof item === 'string') {
        kept.push(trimToTokenBudget(item, budget));
      } else {
        const truncated = trimToTokenBudget(safeStringify(item), budget);
        kept.push(truncated);
      }
      break;
    }
    if (used + cost > budget) break;
    kept.push(item);
    used += cost;
  }

  return kept;
}

/**
 * Wrap untrusted content inside an explicit boundary tag so the model treats it as data.
 * Escapes closing `</untrusted` tags to `&lt;/untrusted` (case-insensitive).
 * @param {string} source
 * @param {unknown} payload
 * @returns {string}
 */
export function wrapUntrusted(source, payload) {
  const cleanSource = String(source || 'tool_output')
    .replace(/[^a-zA-Z0-9._:-]/g, '_')
    .slice(0, 64);
  const raw = typeof payload === 'string' ? payload : safeStringify(payload, true);
  const escaped = raw
    .replace(/<\/untrusted/gi, '&lt;/untrusted')
    .replace(/<\/tool_call/gi, '&lt;/tool_call');
  return `<untrusted source="${cleanSource}">\n${escaped}\n</untrusted>`;
}

function safeStringify(value, pretty = false) {
  try {
    return JSON.stringify(value, null, pretty ? 2 : 0) ?? '';
  } catch {
    return String(value ?? '');
  }
}

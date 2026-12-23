/**
 * Client-side SQLite WASM (sql.js) + IndexedDB persistence with 350ms debounce,
 * visibilitychange/pagehide flush, and 1-click .db export/import validating the
 * 16-byte "SQLite format 3\0" header.
 */

const IDB_NAME = 'cutline_lab_sqlite_v1';
const IDB_STORE = 'blobs';
const IDB_KEY = 'db_v1';
const SQLITE_HEADER = 'SQLite format 3\0';

let SQL = null;
let activeDb = null;
let flushTimer = null;
let statusCb = null;

function openIdb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet() {
  try {
    const idb = await openIdb();
    return await new Promise((resolve) => {
      const tx = idb.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function idbPut(bytes) {
  try {
    const idb = await openIdb();
    await new Promise((resolve) => {
      const tx = idb.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(bytes, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Graceful no-op in private/restricted storage contexts
  }
}

function ensureSchema(db) {
  db.run(`
    CREATE TABLE IF NOT EXISTS progress (
      case_id TEXT PRIMARY KEY,
      stars INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS recipes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      prompt TEXT NOT NULL,
      rpc_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS brief (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

function hasSqliteHeader(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 16) return false;
  for (let i = 0; i < 16; i += 1) {
    if (bytes[i] !== SQLITE_HEADER.charCodeAt(i)) return false;
  }
  return true;
}

export async function flushDbNow() {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (!activeDb) return;
  try {
    const bytes = activeDb.export();
    await idbPut(bytes);
    if (statusCb) statusCb(`SQLite: saved (${Math.round(bytes.length / 1024)} KB)`);
  } catch {
    if (statusCb) statusCb('SQLite: memory only');
  }
}

function scheduleFlush() {
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    flushDbNow().catch(() => {});
  }, 350);
}

export async function initSqliteStore(onStatus) {
  statusCb = onStatus;
  if (typeof window === 'undefined') return null;

  try {
    const [{ default: initSqlJs }, { default: sqlWasmUrl }] = await Promise.all([
      import('sql.js'),
      import('sql.js/dist/sql-wasm-browser.wasm?url'),
    ]);
    SQL = await initSqlJs({
      locateFile: () => sqlWasmUrl,
    });
    const saved = await idbGet();
    if (saved && hasSqliteHeader(saved)) {
      activeDb = new SQL.Database(saved);
    } else {
      activeDb = new SQL.Database();
    }
    ensureSchema(activeDb);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushDbNow().catch(() => {});
    });
    window.addEventListener('pagehide', () => {
      flushDbNow().catch(() => {});
    });

    const count = getRecipeCount();
    if (onStatus) onStatus(`SQLite: ready (${count} recipes)`);
    return {
      completedCases: loadCompletedCases(),
      brief: loadBrief(),
      recipeCount: count,
    };
  } catch {
    if (onStatus) onStatus('SQLite: fallback');
    return null;
  }
}

export function loadCompletedCases() {
  if (!activeDb) return {};
  const out = {};
  const res = activeDb.exec('SELECT case_id, stars FROM progress');
  if (res.length) {
    for (const [caseId, stars] of res[0].values) {
      out[String(caseId)] = Number(stars) || 0;
    }
  }
  return out;
}

export function saveCaseProgress(caseId, stars) {
  if (!activeDb) return;
  activeDb.run(
    'INSERT OR REPLACE INTO progress (case_id, stars, updated_at) VALUES (?, ?, ?)',
    [String(caseId), Number(stars) || 0, new Date().toISOString()]
  );
  scheduleFlush();
}

export function saveRecipe({ title, prompt, rpcJson }) {
  if (!activeDb) return;
  activeDb.run(
    'INSERT INTO recipes (title, prompt, rpc_json, created_at) VALUES (?, ?, ?, ?)',
    [String(title).slice(0, 80), String(prompt).slice(0, 500), String(rpcJson), new Date().toISOString()]
  );
  scheduleFlush();
}

export function getRecipeCount() {
  if (!activeDb) return 0;
  const res = activeDb.exec('SELECT COUNT(*) FROM recipes');
  return res.length ? Number(res[0].values[0][0]) || 0 : 0;
}

export function loadBrief() {
  if (!activeDb) return {};
  const out = {};
  const res = activeDb.exec('SELECT key, value FROM brief');
  if (res.length) {
    for (const [k, v] of res[0].values) out[String(k)] = String(v);
  }
  return out;
}

export function saveBriefEntry(key, value) {
  if (!activeDb) return;
  activeDb.run('INSERT OR REPLACE INTO brief (key, value) VALUES (?, ?)', [String(key), String(value)]);
  scheduleFlush();
}

export function exportDbBytes() {
  if (!activeDb) return null;
  return activeDb.export();
}

export async function importDbBytes(bytes) {
  if (!SQL) throw new Error('SQLite runtime not loaded');
  if (!hasSqliteHeader(bytes)) throw new Error('Invalid SQLite file header');
  const candidate = new SQL.Database(bytes);
  ensureSchema(candidate);
  if (activeDb) activeDb.close();
  activeDb = candidate;
  await flushDbNow();
  return {
    completedCases: loadCompletedCases(),
    brief: loadBrief(),
    recipeCount: getRecipeCount(),
  };
}

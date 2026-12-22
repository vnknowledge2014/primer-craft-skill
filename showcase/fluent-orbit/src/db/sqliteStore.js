// Browser SQLite WASM (sql.js) + IndexedDB persistence with graceful localStorage fallback.
// Keeps `classifyParaFolderOffline` pure and importable in Node tests without triggering Vite `?url`.

const IDB_NAME = 'fluent_orbit_sqlite_v1';
const IDB_STORE = 'db_blob';
const IDB_KEY = 'sqlite_bytes';
const FALLBACK_KEY = 'fluent_orbit_fallback_v1';
const SQLITE_MAGIC = 'SQLite format 3\0';
const VALID_PARA_FOLDERS = new Set(['projects', 'areas', 'resources', 'archives']);

/**
 * Deterministic offline PARA Method classifier (Projects / Areas / Resources / Archives).
 * Safe to import and run inside Node without DOM or WASM.
 */
export function classifyParaFolderOffline(title = '', bodyMd = '') {
  const combined = `${title}\n${bodyMd}`.toLowerCase();

  // Archives: completed, finished, past checklists, old notes
  const archiveScore = countKeywords(combined, [
    'archive', 'archived', 'completed', 'finished', 'done', 'closed', 'legacy',
    'deprecated', 'past cohort', 'old notes', 'passed exam', 'hoàn thành',
    'đã xong', 'lưu trữ', 'kết thúc',
  ]);

  // Projects: deadline-bound goals, sprints, exam targets, action plans
  const projectScore = countKeywords(combined, [
    'sprint', 'deadline', 'due', 'week', 'weeks', '12-week', '30-day', 'plan',
    'goal', 'target', 'milestone', 'exam date', 'roadmap', 'prep', 'campaign',
    'cue-card bank', 'task list', 'checklist', 'deliverable', 'todo', 'dự án',
    'mục tiêu', 'kế hoạch', 'hạn chót', 'tuần', 'lộ trình',
  ]);

  // Resources: reference catalogs, dictionaries, lists, idioms, guides, templates
  const resourceScore = countKeywords(combined, [
    'resource', 'reference', 'catalog', 'book map', '21-book', 'dictionary',
    'glossary', 'idiom', 'idioms', 'phrasal verb', 'phrasal verbs', 'collocation',
    'template', 'cheatsheet', 'cheat sheet', 'bibliography', 'links', 'source',
    'english for everyone', 'tài liệu', 'tham khảo', 'từ điển', 'thành ngữ',
    'cụm động từ', 'danh sách', 'mẫu câu',
  ]);

  // Areas: ongoing standards/habits/skill maintenance
  const areaScore = countKeywords(combined, [
    'habit', 'daily', 'weekly', 'routine', 'practice', 'ongoing', 'journal',
    'listening', 'speaking', 'reading', 'writing', 'grammar', 'tense', 'tenses',
    'connected speech', 'pronunciation', 'fluency', 'maintenance', 'review',
    'rubric', 'coherence', 'lexical', 'lĩnh vực', 'kỹ năng', 'luyện tập',
    'hàng ngày', 'ngữ pháp', 'phát âm',
  ]);

  const ranked = [
    { folder: 'archives', score: archiveScore * 1.15 },
    { folder: 'projects', score: projectScore * 1.1 },
    { folder: 'resources', score: resourceScore * 1.05 },
    { folder: 'areas', score: areaScore },
  ].sort((a, b) => b.score - a.score);

  if (ranked[0].score > 0) return ranked[0].folder;
  return 'resources';
}

function countKeywords(text, keywords) {
  let score = 0;
  for (const kw of keywords) {
    if (text.includes(kw)) {
      score += kw.includes(' ') ? 2 : 1;
    }
  }
  return score;
}

function safeJsonParse(raw, fallback) {
  if (raw == null || raw === '') return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function hasSqliteMagic(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < 16) return false;
  for (let i = 0; i < 16; i += 1) {
    if (bytes[i] !== SQLITE_MAGIC.charCodeAt(i)) return false;
  }
  return true;
}

function normalizeNote(note = {}) {
  const now = new Date().toISOString();
  const title = String(note.title || 'Untitled Note').trim() || 'Untitled Note';
  const bodyMd = String(note.bodyMd ?? note.body_md ?? '');
  const rawFolder = String(note.folder || '').trim().toLowerCase();
  const folder = VALID_PARA_FOLDERS.has(rawFolder)
    ? rawFolder
    : classifyParaFolderOffline(title, bodyMd);
  const tags = Array.isArray(note.tags)
    ? [...new Set(note.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean))]
    : [];

  return {
    id: String(note.id || `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`),
    folder,
    title,
    tags,
    cefr: String(note.cefr || 'A1').trim(),
    skill: String(note.skill || 'all').trim().toLowerCase(),
    efeRef: String(note.efeRef ?? note.efe_ref ?? '').trim(),
    bodyMd,
    updatedAt: String(note.updatedAt || now),
  };
}

function normalizeCard(card = {}) {
  const now = new Date().toISOString();
  const backEn = typeof card.back === 'object' && card.back !== null
    ? String(card.back.en || card.backEn || '')
    : String(card.backEn ?? card.back_en ?? card.back ?? '');
  const backVi = typeof card.back === 'object' && card.back !== null
    ? String(card.back.vi || card.backVi || backEn)
    : String(card.backVi ?? card.back_vi ?? backEn);

  return {
    id: String(card.id || `srs-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`),
    front: String(card.front || '').trim(),
    back: { en: backEn, vi: backVi },
    backEn,
    backVi,
    tag: String(card.tag || 'vocab').trim().toLowerCase(),
    lessonId: String(card.lessonId ?? card.lesson_id ?? ''),
    interval: Math.max(0, Number(card.interval) || 0),
    easeFactor: Math.max(1.3, Number(card.easeFactor ?? card.ease_factor) || 2.5),
    reps: Math.max(0, Number(card.reps) || 0),
    lapses: Math.max(0, Number(card.lapses) || 0),
    lastGrade: card.lastGrade ?? card.last_grade ?? null,
    dueAt: String(card.dueAt ?? card.due_at ?? now),
    updatedAt: String(card.updatedAt ?? card.updated_at ?? now),
  };
}

function normalizeProgress(record = {}) {
  const now = new Date().toISOString();
  const lessonId = String(record.lessonId ?? record.lesson_id ?? '').trim();
  return {
    lessonId,
    skill: String(record.skill || 'listening').trim().toLowerCase(),
    stepIndex: Math.max(0, Number(record.stepIndex ?? record.step_index) || 0),
    completed: Boolean(record.completed),
    band: record.band != null ? Number(record.band) : null,
    score: record.score != null ? Number(record.score) : null,
    accuracy: record.accuracy != null ? Number(record.accuracy) : null,
    attempts: Math.max(0, Number(record.attempts) || 1),
    data: typeof record.data === 'object' && record.data !== null ? record.data : {},
    updatedAt: String(record.updatedAt ?? record.updated_at ?? now),
  };
}

function normalizeChatMessage(msg = {}) {
  const now = new Date().toISOString();
  return {
    id: String(msg.id || `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`),
    role: String(msg.role || 'assistant').trim().toLowerCase(),
    content: String(msg.content ?? ''),
    meta: typeof msg.meta === 'object' && msg.meta !== null ? msg.meta : {},
    createdAt: String(msg.createdAt ?? msg.created_at ?? now),
  };
}

function openIdb() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbLoadBytes() {
  const idb = await openIdb();
  if (!idb) return null;
  return new Promise((resolve) => {
    try {
      const tx = idb.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => {
        const val = req.result;
        if (val instanceof Uint8Array) resolve(val);
        else if (val instanceof ArrayBuffer) resolve(new Uint8Array(val));
        else resolve(null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSaveBytes(bytes) {
  const idb = await openIdb();
  if (!idb) return false;
  return new Promise((resolve) => {
    try {
      const tx = idb.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(bytes, IDB_KEY);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

function createSchema(db) {
  db.run(`
    CREATE TABLE IF NOT EXISTS learner_profile (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS lesson_progress (
      lesson_id TEXT PRIMARY KEY,
      skill TEXT NOT NULL,
      step_index INTEGER NOT NULL DEFAULT 0,
      completed INTEGER NOT NULL DEFAULT 0,
      band REAL,
      score REAL,
      accuracy REAL,
      attempts INTEGER NOT NULL DEFAULT 1,
      data_json TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS srs_cards (
      id TEXT PRIMARY KEY,
      front TEXT NOT NULL,
      back_en TEXT NOT NULL,
      back_vi TEXT NOT NULL,
      tag TEXT NOT NULL DEFAULT 'vocab',
      lesson_id TEXT NOT NULL DEFAULT '',
      interval INTEGER NOT NULL DEFAULT 0,
      ease_factor REAL NOT NULL DEFAULT 2.5,
      reps INTEGER NOT NULL DEFAULT 0,
      lapses INTEGER NOT NULL DEFAULT 0,
      last_grade INTEGER,
      due_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS para_notes (
      id TEXT PRIMARY KEY,
      folder TEXT NOT NULL,
      title TEXT NOT NULL,
      tags_json TEXT NOT NULL DEFAULT '[]',
      cefr TEXT NOT NULL DEFAULT 'A1',
      skill TEXT NOT NULL DEFAULT 'all',
      efe_ref TEXT NOT NULL DEFAULT '',
      body_md TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      meta_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS ai_config (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
}

function queryAllObjects(db, sql, params = []) {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    return rows;
  } finally {
    stmt.free();
  }
}

function seedSqlite(db, paraSeeds, initialCards) {
  const noteCountRow = queryAllObjects(db, 'SELECT COUNT(*) AS cnt FROM para_notes');
  if ((noteCountRow[0]?.cnt || 0) === 0 && Array.isArray(paraSeeds)) {
    const stmt = db.prepare(`
      INSERT OR IGNORE INTO para_notes (id, folder, title, tags_json, cefr, skill, efe_ref, body_md, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    try {
      for (const raw of paraSeeds) {
        const n = normalizeNote(raw);
        stmt.run([n.id, n.folder, n.title, JSON.stringify(n.tags), n.cefr, n.skill, n.efeRef, n.bodyMd, n.updatedAt]);
      }
    } finally {
      stmt.free();
    }
  }

  const cardCountRow = queryAllObjects(db, 'SELECT COUNT(*) AS cnt FROM srs_cards');
  if ((cardCountRow[0]?.cnt || 0) === 0 && Array.isArray(initialCards)) {
    const stmt = db.prepare(`
      INSERT OR IGNORE INTO srs_cards (id, front, back_en, back_vi, tag, lesson_id, interval, ease_factor, reps, lapses, last_grade, due_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    try {
      for (const raw of initialCards) {
        const c = normalizeCard(raw);
        stmt.run([c.id, c.front, c.backEn, c.backVi, c.tag, c.lessonId, c.interval, c.easeFactor, c.reps, c.lapses, c.lastGrade, c.dueAt, c.updatedAt]);
      }
    } finally {
      stmt.free();
    }
  }
}

function formatParaMarkdownBundle(notes) {
  const header = `# Fluent Orbit — PARA Markdown Notebook Export\n\nExported: ${new Date().toISOString()}\nTotal notes: ${notes.length}\n`;
  const sections = notes.map((n) => {
    const frontmatter = [
      '---',
      `id: ${n.id}`,
      `title: ${n.title}`,
      `folder: ${n.folder}`,
      `cefr: ${n.cefr}`,
      `skill: ${n.skill}`,
      n.efeRef ? `efeRef: ${n.efeRef}` : null,
      `tags: [${(n.tags || []).join(', ')}]`,
      `updatedAt: ${n.updatedAt}`,
      '---',
    ].filter(Boolean).join('\n');
    return `${frontmatter}\n\n# ${n.title}\n\n${n.bodyMd}\n`;
  });
  return `${header}\n${sections.join('\n---\n\n')}`;
}

function attachLifecycleFlush(flushFn) {
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushFn();
    });
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('pagehide', () => {
      flushFn();
    });
  }
}

function readLocalStorageFallback() {
  try {
    if (typeof localStorage === 'undefined') return null;
    return safeJsonParse(localStorage.getItem(FALLBACK_KEY), null);
  } catch {
    return null;
  }
}

function writeLocalStorageFallback(data) {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

function createFallbackStore(paraSeeds = [], initialCards = []) {
  const existing = readLocalStorageFallback();
  const state = existing && typeof existing === 'object'
    ? {
        profile: existing.profile || {},
        progress: existing.progress || {},
        cards: existing.cards || {},
        notes: existing.notes || {},
        messages: Array.isArray(existing.messages) ? existing.messages : [],
        aiConfig: existing.aiConfig || {},
      }
    : {
        profile: {},
        progress: {},
        cards: {},
        notes: {},
        messages: [],
        aiConfig: {},
      };

  if (Object.keys(state.notes).length === 0 && Array.isArray(paraSeeds)) {
    for (const raw of paraSeeds) {
      const n = normalizeNote(raw);
      state.notes[n.id] = n;
    }
  }
  if (Object.keys(state.cards).length === 0 && Array.isArray(initialCards)) {
    for (const raw of initialCards) {
      const c = normalizeCard(raw);
      state.cards[c.id] = c;
    }
  }

  let timer = null;
  const flush = async () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    writeLocalStorageFallback(state);
  };
  const schedulePersist = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      flush();
    }, 200);
  };
  attachLifecycleFlush(() => {
    flush();
  });
  writeLocalStorageFallback(state);

  return {
    backend: 'localstorage-fallback',
    flush,
    async getProfile() {
      return { ...state.profile };
    },
    async saveProfile(patch = {}) {
      state.profile = { ...state.profile, ...patch, updatedAt: new Date().toISOString() };
      schedulePersist();
      return { ...state.profile };
    },
    async saveLessonProgress(record) {
      const p = normalizeProgress(record);
      if (!p.lessonId) return null;
      state.progress[p.lessonId] = p;
      schedulePersist();
      return p;
    },
    async listLessonProgress() {
      return Object.values(state.progress);
    },
    async listParaNotes(folder) {
      const all = Object.values(state.notes).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
      if (!folder) return all;
      const f = String(folder).trim().toLowerCase();
      return all.filter((n) => n.folder === f);
    },
    async upsertParaNote(note) {
      const n = normalizeNote(note);
      state.notes[n.id] = n;
      schedulePersist();
      return n;
    },
    async deleteParaNote(id) {
      delete state.notes[String(id)];
      schedulePersist();
      return true;
    },
    async listSrsCards() {
      return Object.values(state.cards).sort((a, b) => String(a.dueAt).localeCompare(String(b.dueAt)));
    },
    async upsertSrsCard(card) {
      const c = normalizeCard(card);
      state.cards[c.id] = c;
      schedulePersist();
      return c;
    },
    async appendChatMessage(msg) {
      const m = normalizeChatMessage(msg);
      state.messages.push(m);
      schedulePersist();
      return m;
    },
    async listChatMessages() {
      return [...state.messages];
    },
    async getAiConfig() {
      return { ...state.aiConfig };
    },
    async saveAiConfig(cfg = {}) {
      state.aiConfig = { ...state.aiConfig, ...cfg };
      schedulePersist();
      return { ...state.aiConfig };
    },
    exportDbBytes() {
      return null;
    },
    async importDbBytes() {
      throw new Error('Binary SQLite import requires the sql.js WASM backend.');
    },
    async exportParaMarkdownBundle() {
      const notes = await this.listParaNotes();
      return formatParaMarkdownBundle(notes);
    },
  };
}

function createSqliteStoreInstance(SQL, initialDb, paraSeeds, initialCards) {
  let db = initialDb;
  createSchema(db);
  seedSqlite(db, paraSeeds, initialCards);

  let persistTimer = null;
  let dirty = false;

  const flush = async () => {
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    if (!dirty) return true;
    dirty = false;
    try {
      const bytes = db.export();
      const saved = await idbSaveBytes(bytes);
      if (!saved) {
        // Mirror minimal JSON backup if IndexedDB blocked
        const notes = await api.listParaNotes();
        const cards = await api.listSrsCards();
        const profile = await api.getProfile();
        writeLocalStorageFallback({ profile, notes: Object.fromEntries(notes.map((n) => [n.id, n])), cards: Object.fromEntries(cards.map((c) => [c.id, c])), progress: {}, messages: [], aiConfig: await api.getAiConfig() });
      }
      return saved;
    } catch {
      return false;
    }
  };

  const schedulePersist = () => {
    dirty = true;
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(() => {
      flush();
    }, 250);
  };

  attachLifecycleFlush(() => {
    flush();
  });

  const api = {
    backend: 'sqlite-wasm',
    flush,
    async getProfile() {
      const rows = queryAllObjects(db, 'SELECT key, value_json FROM learner_profile');
      const profile = {};
      for (const r of rows) {
        profile[r.key] = safeJsonParse(r.value_json, null);
      }
      return profile;
    },
    async saveProfile(patch = {}) {
      const now = new Date().toISOString();
      const stmt = db.prepare(`
        INSERT INTO learner_profile (key, value_json, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at
      `);
      try {
        for (const [key, val] of Object.entries(patch)) {
          if (val === undefined) continue;
          stmt.run([key, JSON.stringify(val), now]);
        }
      } finally {
        stmt.free();
      }
      schedulePersist();
      return api.getProfile();
    },
    async saveLessonProgress(record) {
      const p = normalizeProgress(record);
      if (!p.lessonId) return null;
      db.run(
        `INSERT INTO lesson_progress (lesson_id, skill, step_index, completed, band, score, accuracy, attempts, data_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(lesson_id) DO UPDATE SET
           skill = excluded.skill,
           step_index = excluded.step_index,
           completed = excluded.completed,
           band = excluded.band,
           score = excluded.score,
           accuracy = excluded.accuracy,
           attempts = excluded.attempts,
           data_json = excluded.data_json,
           updated_at = excluded.updated_at`,
        [p.lessonId, p.skill, p.stepIndex, p.completed ? 1 : 0, p.band, p.score, p.accuracy, p.attempts, JSON.stringify(p.data), p.updatedAt]
      );
      schedulePersist();
      return p;
    },
    async listLessonProgress() {
      const rows = queryAllObjects(db, 'SELECT * FROM lesson_progress ORDER BY updated_at DESC');
      return rows.map((r) => ({
        lessonId: r.lesson_id,
        skill: r.skill,
        stepIndex: r.step_index,
        completed: Boolean(r.completed),
        band: r.band,
        score: r.score,
        accuracy: r.accuracy,
        attempts: r.attempts,
        data: safeJsonParse(r.data_json, {}),
        updatedAt: r.updated_at,
      }));
    },
    async listParaNotes(folder) {
      const rows = folder
        ? queryAllObjects(db, 'SELECT * FROM para_notes WHERE folder = ? ORDER BY updated_at DESC', [String(folder).trim().toLowerCase()])
        : queryAllObjects(db, 'SELECT * FROM para_notes ORDER BY updated_at DESC');
      return rows.map((r) => ({
        id: r.id,
        folder: r.folder,
        title: r.title,
        tags: safeJsonParse(r.tags_json, []),
        cefr: r.cefr,
        skill: r.skill,
        efeRef: r.efe_ref,
        bodyMd: r.body_md,
        updatedAt: r.updated_at,
      }));
    },
    async upsertParaNote(note) {
      const n = normalizeNote(note);
      db.run(
        `INSERT INTO para_notes (id, folder, title, tags_json, cefr, skill, efe_ref, body_md, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           folder = excluded.folder,
           title = excluded.title,
           tags_json = excluded.tags_json,
           cefr = excluded.cefr,
           skill = excluded.skill,
           efe_ref = excluded.efe_ref,
           body_md = excluded.body_md,
           updated_at = excluded.updated_at`,
        [n.id, n.folder, n.title, JSON.stringify(n.tags), n.cefr, n.skill, n.efeRef, n.bodyMd, n.updatedAt]
      );
      schedulePersist();
      return n;
    },
    async deleteParaNote(id) {
      db.run('DELETE FROM para_notes WHERE id = ?', [String(id)]);
      schedulePersist();
      return true;
    },
    async listSrsCards() {
      const rows = queryAllObjects(db, 'SELECT * FROM srs_cards ORDER BY due_at ASC');
      return rows.map((r) => ({
        id: r.id,
        front: r.front,
        back: { en: r.back_en, vi: r.back_vi },
        backEn: r.back_en,
        backVi: r.back_vi,
        tag: r.tag,
        lessonId: r.lesson_id,
        interval: r.interval,
        easeFactor: r.ease_factor,
        reps: r.reps,
        lapses: r.lapses,
        lastGrade: r.last_grade,
        dueAt: r.due_at,
        updatedAt: r.updated_at,
      }));
    },
    async upsertSrsCard(card) {
      const c = normalizeCard(card);
      db.run(
        `INSERT INTO srs_cards (id, front, back_en, back_vi, tag, lesson_id, interval, ease_factor, reps, lapses, last_grade, due_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           front = excluded.front,
           back_en = excluded.back_en,
           back_vi = excluded.back_vi,
           tag = excluded.tag,
           lesson_id = excluded.lesson_id,
           interval = excluded.interval,
           ease_factor = excluded.ease_factor,
           reps = excluded.reps,
           lapses = excluded.lapses,
           last_grade = excluded.last_grade,
           due_at = excluded.due_at,
           updated_at = excluded.updated_at`,
        [c.id, c.front, c.backEn, c.backVi, c.tag, c.lessonId, c.interval, c.easeFactor, c.reps, c.lapses, c.lastGrade, c.dueAt, c.updatedAt]
      );
      schedulePersist();
      return c;
    },
    async appendChatMessage(msg) {
      const m = normalizeChatMessage(msg);
      db.run(
        `INSERT INTO chat_messages (id, role, content, meta_json, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        [m.id, m.role, m.content, JSON.stringify(m.meta), m.createdAt]
      );
      schedulePersist();
      return m;
    },
    async listChatMessages() {
      const rows = queryAllObjects(db, 'SELECT * FROM chat_messages ORDER BY created_at ASC');
      return rows.map((r) => ({
        id: r.id,
        role: r.role,
        content: r.content,
        meta: safeJsonParse(r.meta_json, {}),
        createdAt: r.created_at,
      }));
    },
    async getAiConfig() {
      const rows = queryAllObjects(db, 'SELECT key, value_json FROM ai_config');
      const cfg = {};
      for (const r of rows) {
        cfg[r.key] = safeJsonParse(r.value_json, null);
      }
      return cfg;
    },
    async saveAiConfig(cfg = {}) {
      const now = new Date().toISOString();
      const stmt = db.prepare(`
        INSERT INTO ai_config (key, value_json, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at
      `);
      try {
        for (const [key, val] of Object.entries(cfg)) {
          if (val === undefined) continue;
          stmt.run([key, JSON.stringify(val), now]);
        }
      } finally {
        stmt.free();
      }
      schedulePersist();
      return api.getAiConfig();
    },
    exportDbBytes() {
      return db.export();
    },
    async importDbBytes(rawBytes) {
      const bytes = rawBytes instanceof Uint8Array
        ? rawBytes
        : rawBytes instanceof ArrayBuffer
          ? new Uint8Array(rawBytes)
          : null;
      if (!hasSqliteMagic(bytes)) {
        throw new Error('Invalid SQLite file header (expected "SQLite format 3\\0").');
      }
      const nextDb = new SQL.Database(bytes);
      createSchema(nextDb);
      if (typeof db.close === 'function') db.close();
      db = nextDb;
      dirty = true;
      await flush();
      return true;
    },
    async exportParaMarkdownBundle() {
      const notes = await api.listParaNotes();
      return formatParaMarkdownBundle(notes);
    },
  };

  dirty = true;
  flush();
  return api;
}

export async function openStore(paraSeeds = [], initialCards = []) {
  try {
    const [{ default: initSqlJs }, { default: sqlWasmUrl }] = await Promise.all([
      import('sql.js'),
      import('sql.js/dist/sql-wasm-browser.wasm?url'),
    ]);

    const SQL = await initSqlJs({
      locateFile: () => sqlWasmUrl,
    });

    const savedBytes = await idbLoadBytes();
    const db = savedBytes && hasSqliteMagic(savedBytes)
      ? new SQL.Database(savedBytes)
      : new SQL.Database();

    return createSqliteStoreInstance(SQL, db, paraSeeds, initialCards);
  } catch {
    return createFallbackStore(paraSeeds, initialCards);
  }
}

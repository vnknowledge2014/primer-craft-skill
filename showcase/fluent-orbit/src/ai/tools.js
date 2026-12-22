/**
 * Tool schemas and deterministic/SQLite executors for the Fluent Orbit AI tutor.
 * Zero circular imports: keeps local fallback helpers for PARA classification and IELTS scoring.
 */

import { clampTokenBudget, trimToTokenBudget } from './untrusted.js';

export const UNTRUSTED_TOOL_NAMES = new Set([
  'search_books_catalog',
  'get_lesson_detail',
  'create_or_update_para_note',
  'auto_organize_para',
]);

const VALID_PARA_FOLDERS = new Set(['projects', 'areas', 'resources', 'archives']);
const VALID_CARD_TAGS = new Set(['vocab', 'grammar', 'idiom', 'strategy']);

export const TOOL_SCHEMAS = [
  {
    type: 'function',
    function: {
      name: 'search_books_catalog',
      description:
        'Search all 21 English for Everyone books and TOC unit titles by keyword and optional CEFR tier (0=Pre-A1, 1=A1-A2, 2=B1-B2, 3=C1, 4=C1-C2).',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Short topic, skill, grammar point, or book name.' },
          tier: { type: 'integer', minimum: 0, maximum: 4, description: 'Optional tier filter (0-4).' },
          limit: { type: 'integer', minimum: 1, maximum: 12, description: 'Max matching books.' },
          budget_tokens: { type: 'integer', minimum: 64, maximum: 4000, description: 'Token cap.' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_lesson_detail',
      description: 'Read one Fluent Orbit lesson with its EFE reference, exercise, and LHTL flashcards.',
      parameters: {
        type: 'object',
        properties: {
          lesson_id: { type: 'string', description: 'Lesson id (example: l01-greetings) or number (01).' },
          budget_tokens: { type: 'integer', minimum: 64, maximum: 4000 },
        },
        required: ['lesson_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'grade_ielts_response',
      description:
        'Grade a learner writing or speaking draft across Task Response, Coherence, Lexical Resource, and Grammar.',
      parameters: {
        type: 'object',
        properties: {
          text: { type: 'string', description: 'The learner English response.' },
          task_type: {
            type: 'string',
            enum: ['Task 1', 'Task 2', 'Speaking'],
            description: 'IELTS task format.',
          },
        },
        required: ['text'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_or_update_para_note',
      description: 'Create or update a Markdown note in the learner SQLite PARA notebook.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          folder: { type: 'string', enum: ['projects', 'areas', 'resources', 'archives'] },
          tags: { type: 'array', items: { type: 'string' } },
          cefr: { type: 'string' },
          skill: { type: 'string' },
          efe_ref: { type: 'string' },
          body_md: { type: 'string' },
        },
        required: ['title', 'body_md'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'auto_organize_para',
      description:
        'Sort inbox/unfiled notes (or one specific note_id) into projects, areas, resources, or archives and persist to SQLite.',
      parameters: {
        type: 'object',
        properties: {
          note_id: { type: 'string', description: 'Optional single note ID to classify.' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'add_srs_flashcard',
      description: 'Add a bilingual SM-2 spaced-repetition flashcard into SQLite.',
      parameters: {
        type: 'object',
        properties: {
          front: { type: 'string' },
          back_en: { type: 'string' },
          back_vi: { type: 'string' },
          tag: { type: 'string', enum: ['vocab', 'grammar', 'idiom', 'strategy'] },
        },
        required: ['front', 'back_en'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'ask_learner_question',
      description:
        'Trigger an interactive /grill-me choice card so the learner can answer one clarifying question with one click.',
      parameters: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          context: { type: 'string' },
          step_hint: { type: 'string' },
          options: { type: 'array', items: { type: 'string' } },
        },
        required: ['question'],
      },
    },
  },
];

/**
 * Execute one tutor tool safely.
 * @param {string} name
 * @param {Record<string, any>} args
 * @param {{ store?: any, bookCatalog?: any, lessons?: any[], runtime?: any }} ctx
 * @returns {Promise<{ ok: boolean, data: any, summary: string, events: Array<Record<string, any>>, untrusted: boolean }>}
 */
export async function executeTutorTool(name, args = {}, ctx = {}) {
  const safeArgs = args && typeof args === 'object' ? args : {};
  const untrusted = UNTRUSTED_TOOL_NAMES.has(name);

  try {
    switch (name) {
      case 'search_books_catalog':
        return {
          ...runSearchBooksCatalog(safeArgs, ctx.bookCatalog),
          untrusted,
        };
      case 'get_lesson_detail':
        return {
          ...runGetLessonDetail(safeArgs, ctx.lessons),
          untrusted,
        };
      case 'grade_ielts_response':
        return {
          ...runGradeIeltsResponse(safeArgs),
          untrusted: false,
        };
      case 'create_or_update_para_note':
        return {
          ...(await runCreateOrUpdateParaNote(safeArgs, ctx.store)),
          untrusted,
        };
      case 'auto_organize_para':
        return {
          ...(await runAutoOrganizePara(safeArgs, ctx.store)),
          untrusted,
        };
      case 'add_srs_flashcard':
        return {
          ...(await runAddSrsFlashcard(safeArgs, ctx.store)),
          untrusted: false,
        };
      case 'ask_learner_question':
        return {
          ...runAskLearnerQuestion(safeArgs),
          untrusted: false,
        };
      default:
        return {
          ok: false,
          data: { error: `Unknown tool: ${name}` },
          summary: `Unknown tool "${name}".`,
          events: [],
          untrusted: false,
        };
    }
  } catch (err) {
    return {
      ok: false,
      data: { error: err?.message || 'Tool execution failed.' },
      summary: `${name} failed: ${err?.message || 'error'}`,
      events: [],
      untrusted,
    };
  }
}

function runSearchBooksCatalog(args, bookCatalog) {
  const books = Array.isArray(bookCatalog?.books) ? bookCatalog.books : [];
  const rawQuery = String(args.query || '').trim().toLowerCase();
  const terms = rawQuery.split(/\s+/).filter((t) => t.length >= 2);
  const hasTier = args.tier !== undefined && args.tier !== null && args.tier !== '';
  const tierFilter = hasTier ? Number(args.tier) : null;
  const limit = Math.min(12, Math.max(1, Number(args.limit) || 5));
  const budget = clampTokenBudget(args.budget_tokens, 750);

  const scored = [];
  for (const book of books) {
    if (tierFilter !== null && Number.isFinite(tierFilter) && book.tier !== tierFilter) {
      continue;
    }

    const titleLower = String(book.title || '').toLowerCase();
    const idLower = String(book.id || '').toLowerCase();
    const trackLower = String(book.track || book.folder || '').toLowerCase();
    const cefrLower = String(book.cefr || '').toLowerCase();
    const units = Array.isArray(book.units) ? book.units : [];

    let score = 0;
    const matchedUnits = [];

    if (!terms.length) {
      score = 1;
      for (const u of units.slice(0, 3)) {
        matchedUnits.push(formatUnit(u));
      }
    } else {
      if (rawQuery && titleLower.includes(rawQuery)) score += 12;
      if (rawQuery && idLower.includes(rawQuery)) score += 8;
      if (rawQuery && trackLower.includes(rawQuery)) score += 4;
      if (rawQuery && cefrLower.includes(rawQuery)) score += 4;

      for (const term of terms) {
        if (titleLower.includes(term)) score += 5;
        else if (trackLower.includes(term) || idLower.includes(term)) score += 3;
        else if (cefrLower.includes(term)) score += 2;
      }

      for (const u of units) {
        const uTitle = String(u.title || '').toLowerCase();
        const uSkills = Array.isArray(u.skills) ? u.skills.join(' ').toLowerCase() : '';
        let uScore = 0;
        if (rawQuery && uTitle.includes(rawQuery)) uScore += 6;
        for (const term of terms) {
          if (uTitle.includes(term)) uScore += 3;
          if (uSkills.includes(term)) uScore += 1;
        }
        if (uScore > 0) {
          score += uScore;
          matchedUnits.push({ ...formatUnit(u), _score: uScore });
        }
      }

      matchedUnits.sort((a, b) => b._score - a._score);
    }

    if (score > 0) {
      scored.push({
        score,
        entry: {
          id: book.id,
          title: book.title,
          tier: book.tier,
          cefr: book.cefr,
          ieltsBand: book.ieltsBand,
          pages: book.pages,
          unitCount: book.unitCount ?? units.length,
          matchedUnits: matchedUnits.slice(0, 4).map(({ _score, ...clean }) => clean),
        },
      });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.entry.tier - b.entry.tier);
  const sliced = scored.slice(0, limit).map((item) => item.entry);
  const trimmed = trimToTokenBudget(sliced, budget);

  return {
    ok: true,
    data: {
      totalBooks: bookCatalog?.totalBooks ?? books.length,
      query: rawQuery,
      tier: tierFilter,
      matchCount: scored.length,
      matches: trimmed,
    },
    summary: `Searched ${books.length} books: ${scored.length} matched${rawQuery ? ` "${rawQuery}"` : ''}.`,
    events: [],
  };
}

function runGetLessonDetail(args, lessons) {
  const list = Array.isArray(lessons) ? lessons : [];
  const rawId = String(args.lesson_id || '').trim().toLowerCase();
  const budget = clampTokenBudget(args.budget_tokens, 700);

  if (!rawId) {
    return {
      ok: false,
      data: { error: 'lesson_id is required.' },
      summary: 'Missing lesson_id.',
      events: [],
    };
  }

  const found = list.find((l) => {
    const id = String(l.id || '').toLowerCase();
    const num = String(l.num || '').toLowerCase();
    return id === rawId || num === rawId || id.startsWith(rawId) || id.includes(rawId);
  });

  if (!found) {
    return {
      ok: false,
      data: {
        error: `Lesson "${args.lesson_id}" not found.`,
        availableIds: list.map((l) => l.id),
      },
      summary: `Lesson "${args.lesson_id}" not found.`,
      events: [],
    };
  }

  const detail = {
    id: found.id,
    num: found.num,
    tier: found.tier,
    cefr: found.cefr,
    ieltsTarget: found.ieltsTarget,
    skill: found.skill,
    title: found.title,
    summary: found.summary,
    efeRef: found.efeRef,
    exercise: found.exercise,
    lhtl: found.lhtl,
  };
  const trimmed = trimToTokenBudget([detail], budget)[0] || detail;

  return {
    ok: true,
    data: trimmed,
    summary: `Loaded lesson ${found.id} (${found.cefr}, ${found.skill}).`,
    events: [],
  };
}

function runGradeIeltsResponse(args) {
  const text = String(args.text || '').trim();
  const taskType = ['Task 1', 'Task 2', 'Speaking'].includes(args.task_type)
    ? args.task_type
    : 'Task 2';

  const result = estimateIeltsBandLocal(text, taskType);
  return {
    ok: true,
    data: result,
    summary: `Graded ${taskType} (${result.wordCount} words): Band ${result.overall.toFixed(1)}.`,
    events: [],
  };
}

async function runCreateOrUpdateParaNote(args, store) {
  const title = String(args.title || '').trim();
  const bodyMd = String(args.body_md || '').trim();
  if (!title || !bodyMd) {
    return {
      ok: false,
      data: { error: 'Both title and body_md are required.' },
      summary: 'Cannot save note without title and body_md.',
      events: [],
    };
  }
  if (!store || typeof store.upsertParaNote !== 'function') {
    return {
      ok: false,
      data: { error: 'SQLite PARA store is unavailable.' },
      summary: 'PARA store unavailable.',
      events: [],
    };
  }

  const requestedFolder = String(args.folder || '').trim().toLowerCase();
  const folder = VALID_PARA_FOLDERS.has(requestedFolder)
    ? requestedFolder
    : classifyParaFolderLocal(title, bodyMd);

  const existingNotes =
    typeof store.listParaNotes === 'function' ? await store.listParaNotes() : [];
  const existing = Array.isArray(existingNotes)
    ? existingNotes.find(
        (n) => String(n.title || '').trim().toLowerCase() === title.toLowerCase()
      )
    : null;

  const tags = Array.isArray(args.tags)
    ? [...new Set(args.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean))].slice(0, 8)
    : existing?.tags || [folder, 'ai-note'];

  const note = {
    id: existing?.id || `note-${slugify(title)}-${Date.now().toString(36)}`,
    folder,
    title,
    tags,
    cefr: String(args.cefr || existing?.cefr || 'B1').trim(),
    skill: String(args.skill || existing?.skill || 'all').trim().toLowerCase(),
    efeRef: String(args.efe_ref || existing?.efeRef || '').trim(),
    bodyMd,
    updatedAt: new Date().toISOString(),
  };

  await store.upsertParaNote(note);
  const action = existing ? 'updated' : 'created';
  return {
    ok: true,
    data: { saved: true, action, note },
    summary: `${action === 'created' ? 'Created' : 'Updated'} PARA note "${note.title}" in ${folder}.`,
    events: [{ type: 'para_updated', action, note }],
  };
}

async function runAutoOrganizePara(args, store) {
  if (!store || typeof store.listParaNotes !== 'function' || typeof store.upsertParaNote !== 'function') {
    return {
      ok: false,
      data: { error: 'SQLite PARA store is unavailable.' },
      summary: 'PARA store unavailable.',
      events: [],
    };
  }

  const allNotes = (await store.listParaNotes()) || [];
  const targetId = String(args.note_id || '').trim();

  let candidates = [];
  if (targetId) {
    candidates = allNotes.filter((n) => n.id === targetId);
  } else {
    const inboxNotes = allNotes.filter((n) => !VALID_PARA_FOLDERS.has(String(n.folder || '').toLowerCase()));
    candidates = inboxNotes.length > 0 ? inboxNotes : allNotes;
  }

  const changes = [];
  for (const note of candidates) {
    const currentFolder = String(note.folder || 'inbox').toLowerCase();
    const targetFolder = classifyParaFolderLocal(note.title, note.bodyMd);
    if (currentFolder !== targetFolder || !VALID_PARA_FOLDERS.has(currentFolder)) {
      const updated = {
        ...note,
        folder: targetFolder,
        updatedAt: new Date().toISOString(),
      };
      await store.upsertParaNote(updated);
      changes.push({
        id: note.id,
        title: note.title,
        from: currentFolder || 'inbox',
        to: targetFolder,
        reason: explainParaChoice(note.title, note.bodyMd, targetFolder),
      });
    }
  }

  return {
    ok: true,
    data: {
      checkedCount: candidates.length,
      movedCount: changes.length,
      changes,
    },
    summary: `Sorted ${candidates.length} PARA note(s); moved ${changes.length}.`,
    events: changes.length > 0 ? [{ type: 'para_updated', action: 'organized', changes }] : [],
  };
}

async function runAddSrsFlashcard(args, store) {
  const front = String(args.front || '').trim();
  const backEn = String(args.back_en || '').trim();
  const backVi = String(args.back_vi || '').trim() || backEn;
  const rawTag = String(args.tag || 'vocab').trim().toLowerCase();
  const tag = VALID_CARD_TAGS.has(rawTag) ? rawTag : 'vocab';

  if (!front || !backEn) {
    return {
      ok: false,
      data: { error: 'front and back_en are required.' },
      summary: 'Missing flashcard front or back_en.',
      events: [],
    };
  }
  if (!store || typeof store.upsertSrsCard !== 'function') {
    return {
      ok: false,
      data: { error: 'SQLite SRS store is unavailable.' },
      summary: 'SRS store unavailable.',
      events: [],
    };
  }

  const card = {
    id: `srs-${slugify(front).slice(0, 24)}-${Date.now().toString(36)}`,
    front,
    back: { en: backEn, vi: backVi },
    tag,
    interval: 1,
    easeFactor: 2.5,
    reps: 0,
    lapses: 0,
    dueAt: new Date().toISOString(),
  };

  await store.upsertSrsCard(card);
  return {
    ok: true,
    data: { created: true, card },
    summary: `Added SM-2 flashcard "${front}" (${tag}).`,
    events: [{ type: 'srs_updated', action: 'created', card }],
  };
}

function runAskLearnerQuestion(args) {
  const question = String(args.question || '').trim() || 'Which IELTS goal should we focus on first?';
  const context = String(args.context || '').trim();
  const stepHint = String(args.step_hint || 'Step 1').trim();
  const rawOptions = Array.isArray(args.options) ? args.options : [];
  const options = rawOptions
    .map((o) => String(o || '').trim())
    .filter(Boolean)
    .slice(0, 6);

  const payload = {
    interrupted: true,
    question,
    context,
    stepHint,
    step_hint: stepHint,
    options: options.length > 0 ? options : ['Band 5.5', 'Band 6.5', 'Band 7.5', 'Band 8.0+'],
  };

  return {
    ok: true,
    data: payload,
    summary: `Asked learner: "${question}"`,
    events: [{ type: 'question', ...payload }],
  };
}

/**
 * Deterministic local PARA folder classifier (kept self-contained inside src/ai/).
 * @param {string} title
 * @param {string} bodyMd
 * @returns {'projects' | 'areas' | 'resources' | 'archives'}
 */
export function classifyParaFolderLocal(title = '', bodyMd = '') {
  const text = `${title} ${bodyMd}`.toLowerCase();
  if (/(archive|completed|done|finished|old checklist|hoàn thành|lưu trữ|đã xong)/.test(text)) {
    return 'archives';
  }
  if (/(sprint|week|deadline|exam date|cue-card bank|plan|target band|12-week|roadmap|kế hoạch|tuần|thi|lộ trình|mục tiêu)/.test(text)) {
    return 'projects';
  }
  if (/(reference|book map|dictionary|idioms|phrasal verbs|template|glossary|21-book|bảng tra|tài liệu|thành ngữ|cụm động từ|từ điển)/.test(text)) {
    return 'resources';
  }
  return 'areas';
}

function explainParaChoice(title, bodyMd, folder) {
  const text = `${title} ${bodyMd}`.toLowerCase();
  if (folder === 'archives') return 'Contains completed/archived status keywords.';
  if (folder === 'projects') return /week|deadline|sprint|roadmap|exam/.test(text)
    ? 'Matches active time-bound goal or sprint.'
    : 'Matches an active target deliverable.';
  if (folder === 'resources') return 'Reference material, book map, or phrase bank.';
  return 'Ongoing English skill area to maintain.';
}

/**
 * Deterministic local IELTS 0.0-9.0 heuristic scorer (zero circular imports).
 * @param {string} text
 * @param {'Task 1' | 'Task 2' | 'Speaking'} taskType
 */
export function estimateIeltsBandLocal(text, taskType = 'Task 2') {
  const clean = String(text || '').trim();
  const words = clean ? clean.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const sentences = clean.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const sentenceCount = Math.max(1, sentences.length);
  const uniqueWords = new Set(words.map((w) => w.toLowerCase().replace(/[^a-z'-]/g, '')).filter(Boolean));
  const lexicalRatio = wordCount > 0 ? uniqueWords.size / wordCount : 0;

  const targetMin = taskType === 'Task 1' ? 150 : taskType === 'Speaking' ? 60 : 250;
  const ratio = Math.min(1.2, wordCount / targetMin);

  const lower = clean.toLowerCase();
  const connectors = [
    'however', 'moreover', 'furthermore', 'consequently', 'therefore', 'although',
    'whereas', 'meanwhile', 'nevertheless', 'for example', 'for instance', 'in addition',
    'as a result', 'in contrast', 'overall', 'significantly', 'while', 'because',
  ];
  const connectorHits = connectors.filter((c) => lower.includes(c)).length;

  const complexMatches = (
    lower.match(/\b(which|that|who|whose|although|though|unless|if|while|whereas|despite|having|been)\b/g) || []
  ).length;
  const academicWords = [
    'trend', 'increase', 'decline', 'evidence', 'impact', 'approach', 'perspective',
    'sustainable', 'benefit', 'challenge', 'factor', 'economy', 'society', 'education',
    'environment', 'technology', 'proportion', 'figure', 'demonstrate', 'illustrate',
  ];
  const academicHits = academicWords.filter((w) => lower.includes(w)).length;

  const avgWordsPerSentence = wordCount / sentenceCount;
  const taskResponse = clampHalfBand(
    wordCount === 0 ? 0 : 3.5 + ratio * 3.8 + (sentenceCount >= 4 ? 0.6 : 0) + (academicHits >= 2 ? 0.5 : 0)
  );
  const coherence = clampHalfBand(
    wordCount === 0 ? 0 : 3.8 + Math.min(2.6, connectorHits * 0.6) + (sentences.length >= 3 ? 0.8 : 0)
  );
  const lexical = clampHalfBand(
    wordCount === 0 ? 0 : 3.6 + lexicalRatio * 2.8 + Math.min(1.8, academicHits * 0.4)
  );
  const grammar = clampHalfBand(
    wordCount === 0
      ? 0
      : 3.8 +
        Math.min(2.2, complexMatches * 0.45) +
        (avgWordsPerSentence >= 12 && avgWordsPerSentence <= 26 ? 0.9 : 0.2)
  );

  // Small penalties for obvious mechanical errors
  let errorCount = 0;
  if (/\bi\b/.test(clean)) errorCount += 1;
  if (/\bdont|cant|wont|doesnt|didnt\b/i.test(clean)) errorCount += 1;
  if (wordCount > 10 && !/[.!?]$/.test(clean)) errorCount += 1;

  const adjustedGrammar = clampHalfBand(Math.max(0, grammar - errorCount * 0.3));
  const overall =
    wordCount === 0
      ? 0
      : roundHalfBand((taskResponse + coherence + lexical + adjustedGrammar) / 4);

  const tips = [];
  if (wordCount < targetMin) {
    tips.push(`Add ${targetMin - wordCount} more words to reach the ${taskType} target (${targetMin}+ words).`);
  }
  if (connectorHits < 2) {
    tips.push('Use 2-3 clear discourse markers such as "However,", "Consequently,", or "Overall,". ');
  }
  if (academicHits < 2) {
    tips.push('Replace repeated basic words with precise topic nouns and verbs.');
  }
  if (complexMatches < 2) {
    tips.push('Combine two short sentences using "although", "which", or "whereas".');
  }
  if (/\bi\b/.test(clean)) {
    tips.push('Capitalize the pronoun "I".');
  }
  if (tips.length === 0) {
    tips.push('Strong control. Trim wordy clauses and check collocations for Band 8+.');
  }

  return {
    taskType,
    wordCount,
    overall,
    taskResponse,
    coherence,
    lexical,
    grammar: adjustedGrammar,
    bandLabel: bandToCefr(overall),
    tips: tips.map((t) => t.trim()),
  };
}

function bandToCefr(band) {
  if (band >= 8.5) return 'C2';
  if (band >= 7.0) return 'C1';
  if (band >= 5.5) return 'B2';
  if (band >= 4.0) return 'B1';
  if (band >= 3.0) return 'A2';
  if (band > 0) return 'A1';
  return 'Pre-A1';
}

function roundHalfBand(num) {
  return Math.round(num * 2) / 2;
}

function clampHalfBand(num) {
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.min(9.0, Math.max(1.0, roundHalfBand(num)));
}

function formatUnit(u) {
  return {
    title: u.title,
    page: u.page,
    skills: Array.isArray(u.skills) ? u.skills : [],
  };
}

function slugify(value) {
  return (
    String(value || 'note')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36) || 'note'
  );
}

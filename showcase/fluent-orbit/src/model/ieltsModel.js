// Pure DOM-free state machine & deterministic IELTS scoring engine.

export const ACTION_INTENTS = Object.freeze({
  NEXT: 'NEXT',
  PREV: 'PREV',
  ADJUST_UP: 'ADJUST_UP',
  ADJUST_DOWN: 'ADJUST_DOWN',
  CONFIRM: 'CONFIRM',
  UNDO: 'UNDO',
  HINT: 'HINT',
  RESET: 'RESET',
});

const MAX_HISTORY = 50;
const MAX_HINTS = 3;
const DEFAULT_STEPS_PER_LESSON = 4;

const DISCOURSE_MARKERS = [
  'however', 'nevertheless', 'nonetheless', 'consequently', 'therefore',
  'furthermore', 'moreover', 'additionally', 'in addition', 'on the other hand',
  'in contrast', 'conversely', 'whereas', 'although', 'even though', 'despite',
  'in spite of', 'meanwhile', 'subsequently', 'ultimately', 'overall',
  'for instance', 'for example', 'specifically', 'notably', 'significantly',
  'in conclusion', 'to summarize', 'to sum up', 'firstly', 'secondly', 'finally',
  'as a result', 'due to', 'because of', 'thus', 'hence', 'similarly', 'likewise',
  'while', 'indeed', 'undoubtedly',
];

const ACADEMIC_WORDS = new Set([
  'significant', 'substantial', 'dramatic', 'gradual', 'decline', 'surge',
  'fluctuate', 'plateau', 'proportion', 'percentage', 'majority', 'minority',
  'sustainable', 'infrastructure', 'innovation', 'productivity', 'phenomenon',
  'consequence', 'implication', 'beneficial', 'detrimental', 'crucial', 'essential',
  'inevitable', 'widespread', 'comprehensive', 'perspective', 'policy', 'economy',
  'economic', 'environmental', 'technological', 'educational', 'demographic',
  'urbanization', 'globalization', 'contribute', 'demonstrate', 'illustrate',
  'indicate', 'emphasize', 'address', 'mitigate', 'enhance', 'facilitate',
  'implement', 'maintain', 'transform', 'allocate', 'prioritize', 'acknowledge',
  'trend', 'correlation', 'contrast', 'evidence', 'argument', 'consensus',
  'criterion', 'factor', 'impact', 'outcome', 'framework', 'potential', 'diverse',
  'accessible', 'efficient', 'resilient', 'conventional', 'contemporary',
  'predominantly', 'considerably', 'steadily', 'sharply', 'slightly', 'approximately',
  'respectively', 'compared', 'whereas', 'nevertheless', 'consequently', 'furthermore',
]);

const COMPLEX_CLAUSE_PATTERNS = [
  /\b(although|though|even though|whereas|while|unless|until|whenever|wherever|provided that|assuming that)\b/gi,
  /\b(which|who|whom|whose|where)\b/gi,
  /\b(if|when)\s+[^.!?;,]{3,},\s+[^.!?]{3,}/gi,
  /\b(having|being|considering|given that|despite|in spite of)\b/gi,
  /;/g,
];

const COMMON_ERROR_PATTERNS = [
  { regex: /\bi\b/g, label: 'Capitalize the pronoun "I".' },
  { regex: /\b(dont|cant|wont|doesnt|didnt|isnt|arent|wasnt|werent|havent|hasnt)\b/gi, label: 'Use full forms or apostrophes in IELTS Writing.' },
  { regex: /\b(more better|more easier|more faster|most best|most biggest)\b/gi, label: 'Avoid double comparatives or superlatives.' },
  { regex: /\b(informations|advices|equipments|furnitures|homeworks|peoples|childrens)\b/gi, label: 'Fix uncountable or irregular plural nouns.' },
  { regex: /\b([a-z]+)\s+\1\b/gi, label: 'Remove repeated adjacent words.' },
  { regex: /\s{2,}/g, label: 'Clean up extra spaces between words.' },
];

const SKILL_KEYS = ['listening', 'speaking', 'reading', 'writing'];

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function roundHalfBand(val) {
  const clamped = clamp(Number.isFinite(val) ? val : 0, 0, 9);
  return Math.round(clamped * 2) / 2;
}

function getStepCount(lessons, lessonIndex) {
  const lesson = lessons[lessonIndex];
  if (lesson && Array.isArray(lesson.steps) && lesson.steps.length > 0) {
    return lesson.steps.length;
  }
  return DEFAULT_STEPS_PER_LESSON;
}

function stepKey(lessonId, stepIndex) {
  return `${lessonId}::${stepIndex}`;
}

function snapshotState(state) {
  return {
    lessonIndex: state.lessonIndex,
    stepIndex: state.stepIndex,
    activeSkill: state.activeSkill,
    adjustment: state.adjustment,
    hintsUsed: state.hintsUsed,
    streak: state.streak,
    combo: state.combo,
    maxStreak: state.maxStreak,
    completedSteps: { ...state.completedSteps },
    confirmedLessons: [...state.confirmedLessons],
    lastFeedback: state.lastFeedback ? { ...state.lastFeedback } : null,
  };
}

export function createInitialState(lessons = []) {
  const safeLessons = Array.isArray(lessons) ? lessons : [];
  const firstSkill = safeLessons[0]?.skill && SKILL_KEYS.includes(safeLessons[0].skill)
    ? safeLessons[0].skill
    : 'listening';

  return {
    lessons: safeLessons,
    lessonIndex: 0,
    stepIndex: 0,
    activeSkill: firstSkill,
    adjustment: 0,
    hintsUsed: 0,
    streak: 0,
    combo: 0,
    maxStreak: 0,
    completedSteps: {},
    confirmedLessons: [],
    lastFeedback: null,
    events: [],
    history: [],
  };
}

function pushHistory(state) {
  const nextHistory = [...state.history, snapshotState(state)];
  if (nextHistory.length > MAX_HISTORY) {
    return nextHistory.slice(nextHistory.length - MAX_HISTORY);
  }
  return nextHistory;
}

export function applyAction(state, rawAction) {
  const action = typeof rawAction === 'string' ? { type: rawAction } : (rawAction || {});
  const type = action.type;
  const lessons = Array.isArray(state?.lessons) ? state.lessons : [];
  const totalLessons = lessons.length;

  if (type === ACTION_INTENTS.RESET) {
    const fresh = createInitialState(lessons);
    const events = [{ type: 'reset', juice: 'light', sfx: 'pop' }];
    return { state: { ...fresh, events }, events };
  }

  if (type === ACTION_INTENTS.UNDO) {
    if (!Array.isArray(state.history) || state.history.length === 0) {
      const events = [{ type: 'undo_empty', juice: 'none', sfx: null }];
      return { state: { ...state, events }, events };
    }
    const prev = state.history[state.history.length - 1];
    const nextHistory = state.history.slice(0, -1);
    const events = [{ type: 'undo', juice: 'light', sfx: 'pop' }];
    return {
      state: {
        ...state,
        ...prev,
        lessons,
        history: nextHistory,
        events,
      },
      events,
    };
  }

  if (type === ACTION_INTENTS.NEXT) {
    if (totalLessons === 0) {
      const events = [{ type: 'noop', juice: 'none', sfx: null }];
      return { state: { ...state, events }, events };
    }
    const history = pushHistory(state);
    if (typeof action.lessonIndex === 'number') {
      const nextLesson = clamp(action.lessonIndex, 0, totalLessons - 1);
      const nextSkill = action.skill && SKILL_KEYS.includes(action.skill)
        ? action.skill
        : (lessons[nextLesson]?.skill || state.activeSkill);
      const events = [{ type: 'navigate', lessonIndex: nextLesson, stepIndex: 0, juice: 'light', sfx: 'pop' }];
      return {
        state: {
          ...state,
          lessonIndex: nextLesson,
          stepIndex: 0,
          activeSkill: nextSkill,
          hintsUsed: 0,
          lastFeedback: null,
          history,
          events,
        },
        events,
      };
    }

    const maxStep = getStepCount(lessons, state.lessonIndex) - 1;
    let nextLesson = state.lessonIndex;
    let nextStep = state.stepIndex;
    let hintsUsed = state.hintsUsed;

    if (state.stepIndex < maxStep) {
      nextStep += 1;
    } else if (state.lessonIndex < totalLessons - 1) {
      nextLesson += 1;
      nextStep = 0;
      hintsUsed = 0;
    } else {
      const events = [{ type: 'boundary_end', juice: 'none', sfx: null }];
      return { state: { ...state, events }, events };
    }

    const events = [{ type: 'step_next', lessonIndex: nextLesson, stepIndex: nextStep, juice: 'light', sfx: 'pop' }];
    return {
      state: {
        ...state,
        lessonIndex: nextLesson,
        stepIndex: nextStep,
        hintsUsed,
        lastFeedback: null,
        history,
        events,
      },
      events,
    };
  }

  if (type === ACTION_INTENTS.PREV) {
    if (totalLessons === 0) {
      const events = [{ type: 'noop', juice: 'none', sfx: null }];
      return { state: { ...state, events }, events };
    }
    const history = pushHistory(state);
    let nextLesson = state.lessonIndex;
    let nextStep = state.stepIndex;
    let hintsUsed = state.hintsUsed;

    if (state.stepIndex > 0) {
      nextStep -= 1;
    } else if (state.lessonIndex > 0) {
      nextLesson -= 1;
      nextStep = getStepCount(lessons, nextLesson) - 1;
      hintsUsed = 0;
    } else {
      const events = [{ type: 'boundary_start', juice: 'none', sfx: null }];
      return { state: { ...state, events }, events };
    }

    const events = [{ type: 'step_prev', lessonIndex: nextLesson, stepIndex: nextStep, juice: 'light', sfx: 'pop' }];
    return {
      state: {
        ...state,
        lessonIndex: nextLesson,
        stepIndex: nextStep,
        hintsUsed,
        lastFeedback: null,
        history,
        events,
      },
      events,
    };
  }

  if (type === ACTION_INTENTS.ADJUST_UP || type === ACTION_INTENTS.ADJUST_DOWN) {
    const delta = type === ACTION_INTENTS.ADJUST_UP ? 1 : -1;
    const nextAdjustment = clamp((state.adjustment ?? 0) + delta, -2, 2);
    if (nextAdjustment === state.adjustment) {
      const events = [{ type: 'adjust_clamped', adjustment: nextAdjustment, juice: 'none', sfx: null }];
      return { state: { ...state, events }, events };
    }
    const history = pushHistory(state);
    const events = [{ type: 'adjust', adjustment: nextAdjustment, juice: 'light', sfx: 'pop' }];
    return {
      state: {
        ...state,
        adjustment: nextAdjustment,
        history,
        events,
      },
      events,
    };
  }

  if (type === ACTION_INTENTS.HINT) {
    const nextHints = clamp((state.hintsUsed ?? 0) + 1, 0, MAX_HINTS);
    if (nextHints === state.hintsUsed) {
      const events = [{ type: 'hint_max', level: MAX_HINTS, juice: 'none', sfx: null }];
      return { state: { ...state, events }, events };
    }
    const history = pushHistory(state);
    const events = [{ type: 'hint', level: nextHints, juice: 'light', sfx: 'pop' }];
    return {
      state: {
        ...state,
        hintsUsed: nextHints,
        lastFeedback: { ok: true, kind: 'hint', level: nextHints },
        history,
        events,
      },
      events,
    };
  }

  if (type === ACTION_INTENTS.CONFIRM) {
    const history = pushHistory(state);
    const isCorrect = action.correct !== false;
    const lessonId = action.lessonId || lessons[state.lessonIndex]?.id || `lesson-${state.lessonIndex}`;
    const skill = action.skill && SKILL_KEYS.includes(action.skill) ? action.skill : state.activeSkill;

    if (!isCorrect) {
      const events = [{ type: 'wrong', lessonId, skill, juice: 'medium', sfx: 'wrong' }];
      return {
        state: {
          ...state,
          streak: 0,
          combo: 0,
          lastFeedback: { ok: false, kind: 'wrong', lessonId, skill, message: action.message || null },
          history,
          events,
        },
        events,
      };
    }

    const nextStreak = (state.streak ?? 0) + 1;
    const nextCombo = (state.combo ?? 0) + 1;
    const nextMaxStreak = Math.max(state.maxStreak ?? 0, nextStreak);
    const key = stepKey(lessonId, state.stepIndex);
    const nextCompleted = { ...state.completedSteps, [key]: true };
    const nextConfirmed = state.confirmedLessons.includes(lessonId)
      ? state.confirmedLessons
      : [...state.confirmedLessons, lessonId];
    const isStreakMilestone = nextStreak > 0 && nextStreak % 3 === 0;
    const events = [
      {
        type: isStreakMilestone ? 'streak' : 'correct',
        lessonId,
        skill,
        streak: nextStreak,
        juice: isStreakMilestone ? 'major' : 'light',
        sfx: isStreakMilestone ? 'streak' : 'correct',
      },
    ];

    return {
      state: {
        ...state,
        streak: nextStreak,
        combo: nextCombo,
        maxStreak: nextMaxStreak,
        completedSteps: nextCompleted,
        confirmedLessons: nextConfirmed,
        lastFeedback: { ok: true, kind: 'correct', lessonId, skill, streak: nextStreak, message: action.message || null },
        history,
        events,
      },
      events,
    };
  }

  const events = [{ type: 'unknown', actionType: type, juice: 'none', sfx: null }];
  return { state: { ...state, events }, events };
}

export function estimateIeltsBand(rawText, taskType = 'Task 2') {
  const text = typeof rawText === 'string' ? rawText.trim() : '';
  const isTask1 = String(taskType).toLowerCase().includes('1');
  const minTarget = isTask1 ? 150 : 250;

  if (!text) {
    return {
      overall: 0,
      taskResponse: 0,
      coherence: 0,
      lexical: 0,
      grammar: 0,
      wordCount: 0,
      lexicalDiversity: 0,
      discourseMarkers: 0,
      complexClauses: 0,
      errorCount: 0,
      tips: [`Write at least ${minTarget} words for IELTS ${isTask1 ? 'Task 1' : 'Task 2'}.`],
    };
  }

  const words = text.match(/[A-Za-z0-9'’-]+/g) || [];
  const wordCount = words.length;
  const lowerText = text.toLowerCase();
  const normalizedWords = words.map((w) => w.toLowerCase().replace(/^['’-]+|['’-]+$/g, '')).filter(Boolean);
  const uniqueWords = new Set(normalizedWords);
  const lexicalDiversity = wordCount > 0 ? Number((uniqueWords.size / wordCount).toFixed(3)) : 0;

  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter((s) => s.length > 0);
  const avgSentenceLen = sentences.length > 0 ? wordCount / sentences.length : wordCount;

  // Discourse markers count (unique + mild bonus for volume)
  let markerHits = 0;
  let uniqueMarkers = 0;
  for (const marker of DISCOURSE_MARKERS) {
    const escaped = marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b${escaped}\\b`, 'gi');
    const matches = lowerText.match(re);
    if (matches && matches.length > 0) {
      uniqueMarkers += 1;
      markerHits += Math.min(matches.length, 3);
    }
  }

  // Academic vocabulary count
  let academicCount = 0;
  const seenAcademic = new Set();
  for (const w of normalizedWords) {
    if (ACADEMIC_WORDS.has(w) && !seenAcademic.has(w)) {
      seenAcademic.add(w);
      academicCount += 1;
    }
  }

  // Complex clause count
  let complexClauses = 0;
  for (const re of COMPLEX_CLAUSE_PATTERNS) {
    const matches = text.match(re);
    if (matches) complexClauses += matches.length;
  }

  // Common errors
  let errorCount = 0;
  const errorTips = [];
  for (const rule of COMMON_ERROR_PATTERNS) {
    const matches = text.match(rule.regex);
    if (matches && matches.length > 0) {
      errorCount += matches.length;
      errorTips.push(rule.label);
    }
  }
  if (!/[.!?]$/.test(text) && wordCount >= 5) {
    errorCount += 1;
    errorTips.push('End your final sentence with proper punctuation.');
  }
  if (avgSentenceLen > 38) {
    errorCount += 1;
    errorTips.push('Break very long run-on sentences into clear clauses.');
  }

  // Task Response (0..9)
  const lengthRatio = wordCount / minTarget;
  let taskResponse = 2.0;
  if (lengthRatio >= 1.15) taskResponse = 7.8;
  else if (lengthRatio >= 1.0) taskResponse = 7.2;
  else if (lengthRatio >= 0.8) taskResponse = 6.3;
  else if (lengthRatio >= 0.6) taskResponse = 5.5;
  else if (lengthRatio >= 0.35) taskResponse = 4.6;
  else if (lengthRatio >= 0.16) taskResponse = 3.8;
  else taskResponse = 2.5;
  if (paragraphs.length >= (isTask1 ? 3 : 4)) taskResponse += 0.6;
  else if (paragraphs.length >= 2) taskResponse += 0.3;
  if (isTask1 && /\d+%?/.test(text)) taskResponse += 0.4;
  if (!isTask1 && /\b(agree|disagree|believe|opinion|reason|example|because|therefore)\b/i.test(text)) {
    taskResponse += 0.4;
  }

  // Coherence & Cohesion (0..9)
  let coherence = 3.0 + Math.min(uniqueMarkers * 0.65, 3.6) + Math.min((paragraphs.length - 1) * 0.55, 1.8);
  if (wordCount < 40) coherence = Math.min(coherence, 4.5);
  else if (wordCount < 90) coherence = Math.min(coherence, 5.5);

  // Lexical Resource (0..9)
  let lexical = 3.0 + Math.min(academicCount * 0.32, 3.2) + Math.min(lexicalDiversity * 3.0, 2.2);
  const longWords = normalizedWords.filter((w) => w.length >= 8).length;
  lexical += Math.min(longWords * 0.08, 0.8);
  if (wordCount < 35) lexical = Math.min(lexical, 4.5);
  else if (wordCount < 80) lexical = Math.min(lexical, 5.5);

  // Grammar Range & Accuracy (0..9)
  let grammar = 4.0 + Math.min(complexClauses * 0.55, 3.2);
  if (avgSentenceLen >= 13 && avgSentenceLen <= 26) grammar += 0.8;
  else if (avgSentenceLen >= 10 && avgSentenceLen <= 32) grammar += 0.4;
  if (errorCount > 0) grammar -= Math.min(errorCount * 0.45, 2.6);
  if (wordCount < 35) grammar = Math.min(grammar, 4.5);
  else if (wordCount < 80) grammar = Math.min(grammar, 5.5);

  const tr = roundHalfBand(taskResponse);
  const cc = roundHalfBand(coherence);
  const lr = roundHalfBand(lexical);
  const gr = roundHalfBand(grammar);
  const overall = roundHalfBand((tr + cc + lr + gr) / 4);

  const tips = [];
  if (wordCount < minTarget) {
    tips.push(`Expand from ${wordCount} to at least ${minTarget} words to unlock full Task Response credit.`);
  }
  if (uniqueMarkers < 3) {
    tips.push('Add clear linkers such as "However,", "Consequently,", and "In addition,". ');
  }
  if (paragraphs.length < (isTask1 ? 3 : 4)) {
    tips.push(`Organize into ${isTask1 ? '3' : '4'} distinct paragraphs with a blank line between them.`);
  }
  if (academicCount < 4) {
    tips.push('Upgrade repeated simple words with precise academic vocabulary.');
  }
  if (complexClauses < 2) {
    tips.push('Include at least two complex clauses using "although", "whereas", or relative pronouns.');
  }
  for (const t of errorTips) {
    if (tips.length < 5 && !tips.includes(t)) tips.push(t);
  }
  if (tips.length === 0) {
    tips.push('Strong control overall. Check nuanced collocations and data precision to push toward Band 8.5–9.0.');
  }

  return {
    overall,
    taskResponse: tr,
    coherence: cc,
    lexical: lr,
    grammar: gr,
    wordCount,
    lexicalDiversity,
    discourseMarkers: markerHits,
    complexClauses,
    errorCount,
    tips: tips.map((t) => t.trim()),
  };
}

export function computeFourSkillRadar(progress) {
  const buckets = {
    listening: [],
    speaking: [],
    reading: [],
    writing: [],
  };

  if (Array.isArray(progress)) {
    for (const item of progress) {
      if (!item || typeof item !== 'object') continue;
      const skill = String(item.skill || '').toLowerCase();
      if (!SKILL_KEYS.includes(skill)) continue;

      let band = null;
      if (typeof item.band === 'number') band = item.band;
      else if (typeof item.score === 'number') {
        band = item.score > 9 ? (item.score / 100) * 9 : item.score;
      } else if (typeof item.accuracy === 'number') {
        band = (clamp(item.accuracy, 0, 100) / 100) * 9;
      } else if (item.completed) {
        band = 6.0;
      }

      if (band !== null && Number.isFinite(band)) {
        buckets[skill].push(clamp(band, 0, 9));
      }
    }
  } else if (progress && typeof progress === 'object') {
    for (const skill of SKILL_KEYS) {
      const val = progress[skill];
      if (typeof val === 'number' && Number.isFinite(val)) {
        buckets[skill].push(val > 9 ? (clamp(val, 0, 100) / 100) * 9 : clamp(val, 0, 9));
      } else if (Array.isArray(val)) {
        for (const n of val) {
          if (typeof n === 'number' && Number.isFinite(n)) {
            buckets[skill].push(n > 9 ? (clamp(n, 0, 100) / 100) * 9 : clamp(n, 0, 9));
          }
        }
      }
    }
  }

  const out = {};
  let sum = 0;
  for (const skill of SKILL_KEYS) {
    const arr = buckets[skill];
    const avg = arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
    out[skill] = roundHalfBand(avg);
    sum += out[skill];
  }

  out.overall = roundHalfBand(sum / SKILL_KEYS.length);
  return out;
}

// Pure DOM-free Learning How to Learn engine:
// Pomodoro (Focused/Diffuse), SM-2 SRS, Interleaved Quiz, Chunk Order & Competence Health.

const DAY_MS = 24 * 60 * 60 * 1000;
const TEN_MIN_MS = 10 * 60 * 1000;

export function createPomodoroState(options = {}) {
  const fastDemo = Boolean(options.fastDemo);
  const focusedDuration = fastDemo ? 10 : 25 * 60;
  const diffuseDuration = fastDemo ? 10 : 5 * 60;
  const mode = options.mode === 'diffuse' ? 'diffuse' : 'focused';

  return {
    mode,
    fastDemo,
    focusedDuration,
    diffuseDuration,
    remainingSec: mode === 'focused' ? focusedDuration : diffuseDuration,
    running: Boolean(options.running),
    completedCycles: 0,
    justSwitched: false,
  };
}

export function tickPomodoro(state, deltaSec = 1) {
  const delta = Math.max(0, Number(deltaSec) || 0);
  if (!state) return createPomodoroState();

  let mode = state.mode === 'diffuse' ? 'diffuse' : 'focused';
  const focusedDuration = state.focusedDuration ?? (state.fastDemo ? 10 : 25 * 60);
  const diffuseDuration = state.diffuseDuration ?? (state.fastDemo ? 10 : 5 * 60);
  let remaining = (state.remainingSec ?? focusedDuration) - delta;
  let completedCycles = state.completedCycles ?? 0;
  let justSwitched = false;

  while (remaining <= 0) {
    justSwitched = true;
    if (mode === 'focused') {
      completedCycles += 1;
      mode = 'diffuse';
      remaining += diffuseDuration;
    } else {
      mode = 'focused';
      remaining += focusedDuration;
    }
    if (delta === 0) break;
  }

  return {
    ...state,
    mode,
    focusedDuration,
    diffuseDuration,
    remainingSec: Math.max(0, Math.round(remaining * 100) / 100),
    completedCycles,
    justSwitched,
  };
}

export function togglePomodoroMode(state) {
  const base = state || createPomodoroState();
  const nextMode = base.mode === 'focused' ? 'diffuse' : 'focused';
  const duration = nextMode === 'focused'
    ? (base.focusedDuration ?? (base.fastDemo ? 10 : 25 * 60))
    : (base.diffuseDuration ?? (base.fastDemo ? 10 : 5 * 60));

  return {
    ...base,
    mode: nextMode,
    remainingSec: duration,
    justSwitched: false,
  };
}

export function setPomodoroFastDemo(state, fastDemo) {
  const base = state || createPomodoroState();
  const fast = Boolean(fastDemo);
  const focusedDuration = fast ? 10 : 25 * 60;
  const diffuseDuration = fast ? 10 : 5 * 60;

  return {
    ...base,
    fastDemo: fast,
    focusedDuration,
    diffuseDuration,
    remainingSec: base.mode === 'diffuse' ? diffuseDuration : focusedDuration,
    justSwitched: false,
  };
}

/**
 * SM-2 spaced repetition scheduler supporting 4-button ratings:
 * 1 = Again, 2 = Hard, 3 = Good, 4 = Easy.
 */
export function scheduleSm2(card = {}, rawGrade = 3, nowMs = Date.now()) {
  const grade = Math.max(1, Math.min(4, Math.round(Number(rawGrade) || 3)));
  const prevReps = Math.max(0, Number(card.reps) || 0);
  const prevInterval = Math.max(0, Number(card.interval) || 0);
  const prevEf = Math.max(1.3, Number(card.easeFactor) || 2.5);
  const prevLapses = Math.max(0, Number(card.lapses) || 0);

  let reps = prevReps;
  let interval = prevInterval;
  let easeFactor = prevEf;
  let lapses = prevLapses;
  let dueAt = nowMs;

  if (grade === 1) {
    // Again: reset streak, re-queue in 10 minutes
    reps = 0;
    interval = 0;
    lapses += 1;
    easeFactor = Math.max(1.3, prevEf - 0.2);
    dueAt = nowMs + TEN_MIN_MS;
  } else if (grade === 2) {
    // Hard
    reps = prevReps === 0 ? 1 : prevReps + 1;
    interval = prevInterval === 0 ? 1 : Math.max(1, Math.round(prevInterval * 1.2));
    easeFactor = Math.max(1.3, prevEf - 0.15);
    dueAt = nowMs + interval * DAY_MS;
  } else if (grade === 3) {
    // Good
    reps = prevReps + 1;
    if (reps === 1) interval = 1;
    else if (reps === 2) interval = 6;
    else interval = Math.max(2, Math.round(Math.max(1, prevInterval) * prevEf));
    easeFactor = Math.max(1.3, prevEf);
    dueAt = nowMs + interval * DAY_MS;
  } else {
    // Easy (grade === 4)
    reps = prevReps + 1;
    if (reps === 1) interval = 4;
    else if (reps === 2) interval = 10;
    else interval = Math.max(4, Math.round(Math.max(1, prevInterval) * prevEf * 1.3));
    easeFactor = Math.max(1.3, prevEf + 0.15);
    dueAt = nowMs + interval * DAY_MS;
  }

  return {
    ...card,
    interval,
    easeFactor: Math.round(easeFactor * 100) / 100,
    reps,
    lapses,
    lastGrade: grade,
    dueAt: new Date(dueAt).toISOString(),
  };
}

function mulberry32(seed) {
  let a = (Number(seed) || 42) >>> 0;
  return function nextRand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deterministicShuffle(items, rng) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildInterleavedQuiz(lessons = [], seed = 42) {
  const safeLessons = Array.isArray(lessons) ? lessons : [];
  const rng = mulberry32(seed);
  const pool = [];

  for (const lesson of safeLessons) {
    if (!lesson || typeof lesson !== 'object') continue;
    const ex = lesson.exercise || {};
    const titleEn = typeof lesson.title === 'object' ? lesson.title.en : String(lesson.title || lesson.id || 'Lesson');

    if (ex.listening && Array.isArray(ex.listening.options) && ex.listening.options.length > 0) {
      pool.push({
        id: `${lesson.id}:listening`,
        lessonId: lesson.id,
        lessonTitle: titleEn,
        skill: 'listening',
        tier: lesson.tier ?? 1,
        cefr: lesson.cefr || 'A1',
        prompt: ex.listening.question || { en: `Listening check: ${titleEn}`, vi: titleEn },
        script: ex.listening.script || '',
        accent: ex.listening.accent || 'en-GB',
        options: ex.listening.options,
        answerIndex: ex.listening.answerIndex ?? 0,
        hint: ex.listening.hint1 || null,
      });
    }

    if (ex.reading && Array.isArray(ex.reading.options) && ex.reading.options.length > 0) {
      pool.push({
        id: `${lesson.id}:reading`,
        lessonId: lesson.id,
        lessonTitle: titleEn,
        skill: 'reading',
        tier: lesson.tier ?? 1,
        cefr: lesson.cefr || 'A1',
        prompt: ex.reading.question || { en: `Reading check: ${titleEn}`, vi: titleEn },
        passage: ex.reading.passage || '',
        options: ex.reading.options,
        answerIndex: ex.reading.answerIndex ?? 0,
        evidenceSentence: ex.reading.evidenceSentence || '',
      });
    }

    if (ex.speaking && ex.speaking.targetPhrase) {
      pool.push({
        id: `${lesson.id}:speaking`,
        lessonId: lesson.id,
        lessonTitle: titleEn,
        skill: 'speaking',
        tier: lesson.tier ?? 1,
        cefr: lesson.cefr || 'A1',
        prompt: ex.speaking.prompt || { en: `Shadow this phrase: ${titleEn}`, vi: titleEn },
        targetPhrase: ex.speaking.targetPhrase,
        keywords: ex.speaking.keywords || [],
        options: null,
        answerIndex: null,
      });
    }

    if (lesson.lhtl && Array.isArray(lesson.lhtl.chunkTokens) && lesson.lhtl.chunkTokens.length >= 2) {
      pool.push({
        id: `${lesson.id}:chunk`,
        lessonId: lesson.id,
        lessonTitle: titleEn,
        skill: 'writing',
        tier: lesson.tier ?? 1,
        cefr: lesson.cefr || 'A1',
        prompt: { en: `Order the key chunk from "${titleEn}".`, vi: `Sắp xếp cụm từ khóa từ "${titleEn}".` },
        targetTokens: lesson.lhtl.chunkTokens,
        shuffledTokens: deterministicShuffle(lesson.lhtl.chunkTokens, rng),
        options: null,
        answerIndex: null,
      });
    }
  }

  // Shuffle within skill buckets then interleave round-robin so adjacent skills differ
  const bySkill = new Map();
  for (const item of pool) {
    if (!bySkill.has(item.skill)) bySkill.set(item.skill, []);
    bySkill.get(item.skill).push(item);
  }
  const skillKeys = deterministicShuffle([...bySkill.keys()], rng);
  for (const key of skillKeys) {
    bySkill.set(key, deterministicShuffle(bySkill.get(key), rng));
  }

  const interleaved = [];
  let added = true;
  while (added) {
    added = false;
    for (const key of skillKeys) {
      const bucket = bySkill.get(key);
      if (bucket && bucket.length > 0) {
        interleaved.push(bucket.shift());
        added = true;
      }
    }
  }

  return interleaved;
}

function normalizeToken(token) {
  return String(token ?? '')
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:"'()[\]{}]+/g, '')
    .replace(/\s+/g, ' ');
}

export function checkChunkOrder(userTokens = [], targetTokens = []) {
  const user = Array.isArray(userTokens) ? userTokens : [];
  const target = Array.isArray(targetTokens) ? targetTokens : [];

  if (target.length === 0) {
    return {
      ok: true,
      exact: true,
      score: 100,
      matches: 0,
      total: 0,
      firstMismatchIndex: -1,
      feedback: 'No target tokens supplied.',
    };
  }

  let matches = 0;
  let firstMismatchIndex = -1;
  for (let i = 0; i < target.length; i += 1) {
    const uNorm = normalizeToken(user[i]);
    const tNorm = normalizeToken(target[i]);
    if (uNorm === tNorm && tNorm.length > 0) {
      matches += 1;
    } else if (firstMismatchIndex === -1) {
      firstMismatchIndex = i;
    }
  }

  const exact = user.length === target.length && matches === target.length;
  const score = Math.round((matches / target.length) * 100);
  let feedback;
  if (exact) {
    feedback = 'Exact chunk order locked into memory.';
  } else if (user.length < target.length) {
    feedback = `Placed ${user.length}/${target.length} tiles. Finish the sequence to check.`;
  } else if (firstMismatchIndex !== -1) {
    feedback = `Check position ${firstMismatchIndex + 1} (${matches}/${target.length} tokens match).`;
  } else {
    feedback = `${matches}/${target.length} tokens match.`;
  }

  return {
    ok: exact,
    exact,
    score,
    matches,
    total: target.length,
    firstMismatchIndex,
    feedback,
  };
}

export function computeCompetenceHealth(passiveViews = 0, activeRecalls = 0) {
  const passive = Math.max(0, Number(passiveViews) || 0);
  const active = Math.max(0, Number(activeRecalls) || 0);
  const total = passive + active;

  if (total === 0) {
    return {
      passiveViews: 0,
      activeRecalls: 0,
      ratio: 0,
      score: 0,
      status: 'starting',
      message: 'Complete your first active recall drill to build real fluency.',
    };
  }

  const ratio = Number((active / total).toFixed(3));
  const score = Math.round(ratio * 100);

  let status = 'balanced';
  let message = 'Healthy mix of study and active retrieval.';
  if (ratio >= 0.65) {
    status = 'mastered';
    message = 'Strong active recall discipline. Your neural chunks are solidifying.';
  } else if (ratio < 0.35 && passive >= 3) {
    status = 'illusion-risk';
    message = 'Illusion of competence warning: too much passive reading, not enough self-testing.';
  } else if (ratio < 0.45) {
    status = 'needs-recall';
    message = 'Close the notes and test yourself with SM-2 flashcards or shadowing.';
  }

  return {
    passiveViews: passive,
    activeRecalls: active,
    ratio,
    score,
    status,
    message,
  };
}

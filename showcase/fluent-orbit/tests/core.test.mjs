import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ACTION_INTENTS,
  createInitialState,
  applyAction,
  estimateIeltsBand,
  computeFourSkillRadar,
} from '../src/model/ieltsModel.js';
import {
  createPomodoroState,
  tickPomodoro,
  togglePomodoroMode,
  setPomodoroFastDemo,
  scheduleSm2,
  buildInterleavedQuiz,
  checkChunkOrder,
  computeCompetenceHealth,
} from '../src/model/lhtlEngine.js';
import { classifyParaFolderOffline } from '../src/db/sqliteStore.js';
import { diffSpokenWords } from '../src/audio/speechAndSfx.js';

const SAMPLE_LESSONS = [
  {
    id: 'l01-intro',
    tier: 1,
    cefr: 'A1',
    skill: 'speaking',
    title: { en: 'First Introductions', vi: 'Tự giới thiệu' },
    steps: [{}, {}, {}, {}],
    exercise: {
      listening: {
        script: 'Good morning, my name is Hannah.',
        accent: 'en-GB',
        question: { en: 'What is her name?', vi: 'Tên cô ấy là gì?' },
        options: ['Hannah', 'Anna', 'Clara', 'Sarah'],
        answerIndex: 0,
      },
      reading: {
        passage: 'Hannah studies architecture in Bristol.',
        question: { en: 'Hannah lives in Bristol.', vi: 'Hannah sống ở Bristol.' },
        options: ['True', 'False', 'Not Given'],
        answerIndex: 0,
        evidenceSentence: 'Hannah studies architecture in Bristol.',
      },
      speaking: {
        prompt: { en: 'Introduce yourself.', vi: 'Giới thiệu bản thân.' },
        targetPhrase: 'Good morning, pleased to meet you',
        keywords: ['morning', 'meet'],
      },
    },
    lhtl: {
      chunkTokens: ['I', 'am', 'pleased', 'to', 'meet', 'you'],
    },
  },
  {
    id: 'l02-trend',
    tier: 2,
    cefr: 'B2',
    skill: 'writing',
    title: { en: 'Describing Trends', vi: 'Mô tả xu hướng' },
    steps: [{}, {}, {}, {}],
    exercise: {
      listening: {
        script: 'Solar output rose by twenty percent.',
        accent: 'en-US',
        question: { en: 'How much did solar output rise?', vi: 'Tăng bao nhiêu?' },
        options: ['10%', '20%', '30%', '40%'],
        answerIndex: 1,
      },
      reading: {
        passage: 'Urban cycling doubled between 2018 and 2024.',
        question: { en: 'Cycling declined over time.', vi: 'Đạp xe giảm.' },
        options: ['True', 'False', 'Not Given'],
        answerIndex: 1,
        evidenceSentence: 'Urban cycling doubled between 2018 and 2024.',
      },
      speaking: {
        prompt: { en: 'Report a trend.', vi: 'Nêu xu hướng.' },
        targetPhrase: 'The proportion rose steadily',
        keywords: ['proportion', 'steadily'],
      },
    },
    lhtl: {
      chunkTokens: ['Overall,', 'the', 'trend', 'rose', 'steadily'],
    },
  },
];

// ---- ieltsModel.js ----

test('ieltsModel: ACTION_INTENTS navigation, hints, streak, undo, and reset', () => {
  const s0 = createInitialState(SAMPLE_LESSONS);
  assert.equal(s0.lessonIndex, 0);
  assert.equal(s0.stepIndex, 0);
  assert.equal(s0.streak, 0);

  const r1 = applyAction(s0, ACTION_INTENTS.NEXT);
  assert.equal(r1.state.stepIndex, 1);
  assert.equal(s0.stepIndex, 0, 'original state remains immutable');

  const r2 = applyAction(r1.state, ACTION_INTENTS.HINT);
  assert.equal(r2.state.hintsUsed, 1);

  const r3 = applyAction(r2.state, ACTION_INTENTS.ADJUST_UP);
  assert.equal(r3.state.adjustment, 1);
  const r3b = applyAction(r3.state, ACTION_INTENTS.ADJUST_DOWN);
  assert.equal(r3b.state.adjustment, 0);

  let st = r3b.state;
  st = applyAction(st, { type: ACTION_INTENTS.CONFIRM, correct: true, skill: 'speaking' }).state;
  st = applyAction(st, { type: ACTION_INTENTS.CONFIRM, correct: true, skill: 'speaking' }).state;
  const streakRes = applyAction(st, { type: ACTION_INTENTS.CONFIRM, correct: true, skill: 'speaking' });
  assert.equal(streakRes.state.streak, 3);
  assert.equal(streakRes.state.combo, 3);
  assert.equal(streakRes.events[0].type, 'streak');

  const wrongRes = applyAction(streakRes.state, { type: ACTION_INTENTS.CONFIRM, correct: false });
  assert.equal(wrongRes.state.streak, 0);
  assert.equal(wrongRes.state.combo, 0);
  assert.equal(wrongRes.events[0].type, 'wrong');

  const undone = applyAction(wrongRes.state, ACTION_INTENTS.UNDO);
  assert.equal(undone.state.streak, 3, 'UNDO restores streak before wrong answer');

  const back = applyAction(s0, ACTION_INTENTS.PREV);
  assert.equal(back.state.stepIndex, 0);
  assert.equal(back.events[0].type, 'boundary_start');

  const reset = applyAction(wrongRes.state, ACTION_INTENTS.RESET);
  assert.equal(reset.state.lessonIndex, 0);
  assert.equal(reset.state.streak, 0);
  assert.equal(reset.state.history.length, 0);
});

test('ieltsModel: estimateIeltsBand ranks developed academic essay far above short draft', () => {
  const empty = estimateIeltsBand('', 'Task 2');
  assert.equal(empty.overall, 0);
  assert.ok(empty.tips.length >= 1);

  const weak = estimateIeltsBand('i think car is more better and dont like bus peoples');
  const strongEssay = [
    'In contemporary cities, governments face a crucial dilemma over whether to prioritize public transport infrastructure or expand private road networks. Although private vehicles offer convenience, I firmly believe that investing in reliable rail and bus systems yields far greater economic and environmental benefits.',
    'Firstly, efficient mass transit mitigates traffic congestion and enhances overall productivity. When commuters can rely on punctual trains, cities reduce wasted fuel and carbon emissions. Furthermore, public transport makes employment opportunities accessible to a broader demographic, whereas car dependency disproportionately burdens lower-income residents.',
    'Conversely, critics argue that expanding highways stimulates immediate regional trade; however, numerous urban studies demonstrate that additional lanes frequently trigger induced demand. Consequently, congestion returns rapidly unless sustainable alternatives are implemented alongside road maintenance.',
    'For instance, European capitals that allocated substantial budgets to cycling corridors and metro networks achieved measurable improvements in air quality and urban resilience. These outcomes illustrate how long-term policy consensus transforms daily mobility.',
    'In conclusion, although road upkeep remains necessary, directing the majority of public investment toward clean, comprehensive transit represents the most sustainable strategy. Therefore, policymakers should prioritize integrated rail and bus networks for future generations.',
  ].join('\n\n');

  const strong = estimateIeltsBand(strongEssay, 'Task 2');
  assert.ok(strong.overall >= 7.0, `expected >= 7.0, got ${strong.overall}`);
  assert.ok(strong.overall <= 9.0);
  assert.ok(strong.overall > weak.overall + 2.0, `strong (${strong.overall}) should clearly exceed weak (${weak.overall})`);
  assert.ok(weak.errorCount >= 2, 'weak draft should trigger grammar/error detections');
});

test('ieltsModel: computeFourSkillRadar computes 4 skills and half-band overall', () => {
  const radar = computeFourSkillRadar([
    { skill: 'listening', band: 7.0 },
    { skill: 'listening', band: 8.0 },
    { skill: 'speaking', accuracy: 78 },
    { skill: 'reading', score: 85 },
    { skill: 'writing', band: 6.5 },
  ]);
  assert.equal(radar.listening, 7.5);
  assert.equal(radar.speaking, 7.0);
  assert.equal(radar.reading, 7.5);
  assert.equal(radar.writing, 6.5);
  assert.ok(radar.overall >= 6.5 && radar.overall <= 8.0);
});

// ---- lhtlEngine.js ----

test('lhtlEngine: Pomodoro standard + fastDemo + toggle mode', () => {
  const standard = createPomodoroState();
  assert.equal(standard.mode, 'focused');
  assert.equal(standard.remainingSec, 1500);

  const toggled = togglePomodoroMode(standard);
  assert.equal(toggled.mode, 'diffuse');
  assert.equal(toggled.remainingSec, 300);

  const fast = setPomodoroFastDemo(standard, true);
  assert.equal(fast.remainingSec, 10);
  const switched = tickPomodoro(fast, 10);
  assert.equal(switched.mode, 'diffuse');
  assert.equal(switched.completedCycles, 1);
  assert.equal(switched.justSwitched, true);
  assert.equal(switched.remainingSec, 10);
});

test('lhtlEngine: SM-2 scheduling respects grades 1..4', () => {
  const now = Date.UTC(2026, 11, 22, 0, 0, 0);
  const card = { id: 'c1', reps: 0, interval: 0, easeFactor: 2.5, lapses: 0 };

  const good1 = scheduleSm2(card, 3, now);
  assert.equal(good1.reps, 1);
  assert.equal(good1.interval, 1);

  const good2 = scheduleSm2(good1, 3, now);
  assert.equal(good2.reps, 2);
  assert.equal(good2.interval, 6);

  const easy = scheduleSm2(good2, 4, now);
  assert.ok(easy.interval > good2.interval);
  assert.ok(easy.easeFactor > good2.easeFactor);

  const again = scheduleSm2(easy, 1, now);
  assert.equal(again.reps, 0);
  assert.equal(again.interval, 0);
  assert.equal(again.lapses, 1);
  assert.ok(again.easeFactor < easy.easeFactor);
  assert.ok(Date.parse(again.dueAt) > now);
});

test('lhtlEngine: buildInterleavedQuiz is deterministic and mixes skills', () => {
  const q1 = buildInterleavedQuiz(SAMPLE_LESSONS, 99);
  const q2 = buildInterleavedQuiz(SAMPLE_LESSONS, 99);
  assert.deepEqual(q1, q2);
  assert.equal(q1.length, 8);
  assert.notEqual(q1[0].skill, q1[1].skill, 'adjacent quiz items interleave skills');
});

test('lhtlEngine: checkChunkOrder and computeCompetenceHealth', () => {
  const ok = checkChunkOrder(['Overall,', 'the', 'trend', 'rose', 'steadily'], ['overall', 'the', 'trend', 'rose', 'steadily']);
  assert.equal(ok.ok, true);
  assert.equal(ok.score, 100);

  const wrong = checkChunkOrder(['the', 'Overall', 'trend', 'rose', 'steadily'], ['Overall', 'the', 'trend', 'rose', 'steadily']);
  assert.equal(wrong.ok, false);
  assert.equal(wrong.firstMismatchIndex, 0);

  const risk = computeCompetenceHealth(12, 2);
  assert.equal(risk.status, 'illusion-risk');
  const strong = computeCompetenceHealth(3, 10);
  assert.equal(strong.status, 'mastered');
});

// ---- sqliteStore.js (Node-safe export) ----

test('sqliteStore: classifyParaFolderOffline routes notes into all 4 PARA folders', () => {
  assert.equal(
    classifyParaFolderOffline('IELTS Band 7.5 12-Week Sprint', 'Target deadline and weekly milestones for exam date'),
    'projects'
  );
  assert.equal(
    classifyParaFolderOffline('Grammar & Connected Speech', 'Daily listening practice and ongoing fluency habit'),
    'areas'
  );
  assert.equal(
    classifyParaFolderOffline('English for Everyone 21-Book Map', 'Reference catalog of idioms, phrasal verbs, and dictionary'),
    'resources'
  );
  assert.equal(
    classifyParaFolderOffline('Completed A1-A2 Foundation Checklist', 'Archived notes finished and done last term'),
    'archives'
  );
});

// ---- speechAndSfx.js (Node-safe export) ----

test('speechAndSfx: diffSpokenWords normalizes punctuation and computes accuracy', () => {
  const exact = diffSpokenWords('Good morning, pleased to meet you!', 'good morning pleased to meet you');
  assert.equal(exact.accuracy, 100);
  assert.equal(exact.matchedCount, 6);
  assert.ok(exact.diff.every((d) => d.status === 'match'));

  const partial = diffSpokenWords('The proportion rose steadily', 'The proportion fell steadily');
  assert.equal(partial.accuracy, 75);
  assert.ok(partial.diff.some((d) => d.status === 'missing' && d.word === 'rose'));
  assert.ok(partial.diff.some((d) => d.status === 'extra' && d.word === 'fell'));
});

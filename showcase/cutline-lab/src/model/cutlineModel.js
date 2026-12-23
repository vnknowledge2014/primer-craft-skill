/**
 * Pure zero-DOM domain model for Cutline Lab (Concat video-editing simulator).
 * Zero browser/DOM imports — runs identically in Vite and `node --test`.
 */

export const MAX_UNDO_HISTORY = 40;
export const MAX_TOOL_ROUNDS = 5;

export const CAPTION_WORDS = [
  'Concat', 'keeps', 'every', 'cut', 'local,', 'fast,', 'and', 'free', 'of', 'watermarks.',
];

export const CASE_PRESETS = {
  'case-1': {
    id: 'case-1',
    deadAirStart: 1.4,
    jCutLead: 0.7,
    aspect: '16:9',
    endScale: 1.0,
    easing: 'ease-out',
    speed: 1.0,
    preservePitch: true,
    captionSafe: true,
    captionY: 0.78,
    duckMusic: true,
  },
  'case-2': {
    id: 'case-2',
    deadAirStart: 0.2,
    jCutLead: 0.0,
    aspect: '16:9',
    endScale: 1.05,
    easing: 'ease-out',
    speed: 1.0,
    preservePitch: true,
    captionSafe: true,
    captionY: 0.78,
    duckMusic: false,
  },
  'case-3': {
    id: 'case-3',
    deadAirStart: 0.2,
    jCutLead: 0.65,
    aspect: '16:9',
    endScale: 1.0,
    easing: 'linear',
    speed: 1.0,
    preservePitch: true,
    captionSafe: false,
    captionY: 0.93,
    duckMusic: true,
  },
  'case-4': {
    id: 'case-4',
    deadAirStart: 1.8,
    jCutLead: 0.0,
    aspect: '9:16',
    endScale: 1.0,
    easing: 'linear',
    speed: 1.0,
    preservePitch: true,
    captionSafe: false,
    captionY: 0.94,
    duckMusic: false,
  },
};

function clamp(n, lo, hi) {
  return Math.max(lo, Math.min(hi, n));
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function snapshotEditable(state) {
  return {
    playhead: state.playhead,
    snap: state.snap,
    aspect: state.aspect,
    deadAirStart: state.deadAirStart,
    jCutLead: state.jCutLead,
    endScale: state.endScale,
    easing: state.easing,
    speed: state.speed,
    preservePitch: state.preservePitch,
    captionSafe: state.captionSafe,
    captionY: state.captionY,
    duckMusic: state.duckMusic,
    clips: state.clips.map((c) => ({ ...c })),
    nextClipNum: state.nextClipNum,
  };
}

function buildDefaultClips(opts) {
  const dead = round2(clamp(opts.deadAirStart, 0, 3.0));
  const jCut = round2(clamp(opts.jCutLead, 0, 2.0));
  const v2Start = round2(Math.max(2.6, dead + 2.8));
  const a1Start = round2(Math.max(dead, v2Start - jCut));

  return [
    {
      id: 'clip-v1-a',
      trackId: 'V1',
      kind: 'video',
      name: 'Intro A-roll',
      mediaId: 'med-aroll',
      start: 0,
      duration: round2(v2Start),
      sourceStart: 0,
      speed: opts.speed,
      preservePitch: opts.preservePitch,
      scaleStart: 1.0,
      scaleEnd: opts.endScale,
      muted: false,
      volume: 1.0,
      fadeIn: 0,
      fadeOut: 0.15,
    },
    {
      id: 'clip-v2-b',
      trackId: 'V2',
      kind: 'video',
      name: 'B-roll Desk',
      mediaId: 'med-broll',
      start: v2Start,
      duration: 5.2,
      sourceStart: 1.2,
      speed: 1.0,
      preservePitch: true,
      scaleStart: 1.0,
      scaleEnd: opts.endScale,
      muted: false,
      volume: 0.0,
      fadeIn: 0.2,
      fadeOut: 0.25,
    },
    {
      id: 'clip-a1-vo',
      trackId: 'A1',
      kind: 'audio',
      name: 'Voiceover',
      mediaId: 'med-vo',
      start: a1Start,
      duration: 4.8,
      sourceStart: 0.0,
      speed: opts.speed,
      preservePitch: opts.preservePitch,
      scaleStart: 1.0,
      scaleEnd: 1.0,
      muted: false,
      volume: 1.0,
      fadeIn: 0.12,
      fadeOut: 0.2,
    },
    {
      id: 'clip-a2-bg',
      trackId: 'A2',
      kind: 'audio',
      name: 'Music Bed',
      mediaId: 'med-music',
      start: 0,
      duration: round2(v2Start + 5.2),
      sourceStart: 0,
      speed: 1.0,
      preservePitch: true,
      scaleStart: 1.0,
      scaleEnd: 1.0,
      muted: false,
      volume: opts.duckMusic ? 0.22 : 0.72,
      fadeIn: 0.4,
      fadeOut: 0.9,
    },
  ];
}

export function createInitialState(presetId = 'case-1') {
  const preset = CASE_PRESETS[presetId] || CASE_PRESETS['case-1'];
  const base = {
    lessonIndex: 0,
    activeCaseId: preset.id,
    lang: 'en',
    theme: 'light',
    playhead: 1.2,
    snap: true,
    aspect: preset.aspect,
    deadAirStart: preset.deadAirStart,
    jCutLead: preset.jCutLead,
    endScale: preset.endScale,
    easing: preset.easing,
    speed: preset.speed,
    preservePitch: preset.preservePitch,
    captionSafe: preset.captionSafe,
    captionY: preset.captionY,
    duckMusic: preset.duckMusic,
    clips: buildDefaultClips(preset),
    nextClipNum: 10,
    history: [],
    rpcSeq: 1,
    rpcLog: [
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'timeline.read',
        params: { project: 'cutline-demo' },
      },
    ],
    hintLevel: 0,
    hintsUsedByCase: {},
    completedCases: {},
    lastCaseResult: null,
    editCount: 0,
  };
  return base;
}

function pushRpc(state, method, params) {
  const seq = state.rpcSeq + 1;
  const entry = { jsonrpc: '2.0', id: seq, method, params };
  const rpcLog = [...state.rpcLog.slice(-19), entry];
  return { rpcSeq: seq, rpcLog };
}

function pushHistory(state) {
  return [...state.history.slice(-(MAX_UNDO_HISTORY - 1)), snapshotEditable(state)];
}

function syncAudioClipBounds(state) {
  const v2 = state.clips.find((c) => c.trackId === 'V2');
  const v2Start = v2 ? v2.start : 2.8;
  const a1Start = round2(Math.max(0, v2Start - state.jCutLead));
  const totalDur = Math.max(
    6.0,
    ...state.clips.filter((c) => c.trackId !== 'A2').map((c) => c.start + c.duration)
  );
  return state.clips.map((c) => {
    if (c.id === 'clip-a1-vo') return { ...c, start: a1Start };
    if (c.id === 'clip-a2-bg') {
      return {
        ...c,
        duration: round2(totalDur),
        volume: state.duckMusic ? 0.22 : 0.72,
      };
    }
    if (c.kind === 'video') {
      return { ...c, scaleEnd: state.endScale, speed: state.speed, preservePitch: state.preservePitch };
    }
    return c;
  });
}

function applySingleEdit(state, action) {
  switch (action.type) {
    case 'TRIM_LEFT_Q': {
      const target = Math.max(0, state.playhead);
      const cutAmt = action.amount != null
        ? clamp(action.amount, 0.2, state.deadAirStart > 0 ? state.deadAirStart : 2.0)
        : Math.max(0.2, Math.min(state.deadAirStart, target > 0.1 ? target : state.deadAirStart));
      const nextDead = round2(Math.max(0, state.deadAirStart - cutAmt));
      const shifted = state.snap
        ? state.clips.map((c) =>
            c.trackId === 'A2'
              ? c
              : {
                  ...c,
                  start: round2(Math.max(0, c.start - (c.id === 'clip-v1-a' ? 0 : cutAmt))),
                  duration: c.id === 'clip-v1-a' ? round2(Math.max(1.2, c.duration - cutAmt)) : c.duration,
                  sourceStart: c.id === 'clip-v1-a' ? round2(c.sourceStart + cutAmt) : c.sourceStart,
                }
          )
        : state.clips;
      const tmp = { ...state, deadAirStart: nextDead, clips: shifted };
      return {
        next: { ...tmp, clips: syncAudioClipBounds(tmp), playhead: round2(Math.max(0.1, state.playhead - (state.snap ? cutAmt * 0.5 : 0))) },
        rpc: ['clip.trim', { clipId: 'clip-v1-a', edge: 'start', delta: round2(cutAmt), ripple: state.snap }],
        event: 'trim',
      };
    }

    case 'CLEAR_DEAD_AIR': {
      const cutAmt = state.deadAirStart;
      if (cutAmt <= 0.1) return null;
      const shifted = state.clips.map((c) =>
        c.trackId === 'A2'
          ? c
          : {
              ...c,
              start: round2(Math.max(0, c.start - (c.id === 'clip-v1-a' ? 0 : cutAmt))),
              duration: c.id === 'clip-v1-a' ? round2(Math.max(1.6, c.duration - cutAmt)) : c.duration,
              sourceStart: c.id === 'clip-v1-a' ? round2(c.sourceStart + cutAmt) : c.sourceStart,
            }
      );
      const tmp = { ...state, deadAirStart: 0.0, clips: shifted };
      return {
        next: { ...tmp, clips: syncAudioClipBounds(tmp), playhead: 0.2 },
        rpc: ['clip.trim', { clipId: 'clip-v1-a', sourceStart: round2(cutAmt), ripple: true }],
        event: 'trim',
      };
    }

    case 'TRIM_RIGHT_W': {
      const maxEnd = Math.max(...state.clips.filter((c) => c.trackId !== 'A2').map((c) => c.start + c.duration));
      const nextClips = state.clips.map((c) => {
        if (c.trackId === 'V2' && c.duration > 2.2) {
          return { ...c, duration: round2(Math.max(2.0, c.duration - 0.8)) };
        }
        if (c.trackId === 'A2') {
          return { ...c, duration: round2(Math.max(4.0, maxEnd - 0.8)) };
        }
        return c;
      });
      return {
        next: { ...state, clips: nextClips },
        rpc: ['clip.trim', { clipId: 'clip-v2-b', edge: 'end', delta: -0.8 }],
        event: 'trim',
      };
    }

    case 'SPLIT_AT_PLAYHEAD': {
      const t = round2(state.playhead);
      const target = state.clips.find(
        (c) => c.trackId === 'V1' && t > c.start + 0.3 && t < c.start + c.duration - 0.3
      ) || state.clips.find(
        (c) => c.kind === 'video' && t > c.start + 0.3 && t < c.start + c.duration - 0.3
      );
      if (!target) {
        return {
          next: state,
          rpc: ['clips.split', { at: t, status: 'skipped_near_edge' }],
          event: 'noop',
        };
      }
      const leftDur = round2(t - target.start);
      const rightDur = round2(target.duration - leftDur);
      const newId = `clip-${state.nextClipNum}`;
      const left = { ...target, duration: leftDur };
      const right = {
        ...target,
        id: newId,
        name: `${target.name} B`,
        start: t,
        duration: rightDur,
        sourceStart: round2(target.sourceStart + leftDur),
      };
      const clips = state.clips.flatMap((c) => (c.id === target.id ? [left, right] : [c]));
      return {
        next: { ...state, clips, nextClipNum: state.nextClipNum + 1 },
        rpc: ['clips.split', { clipIds: [target.id], at: t }],
        event: 'split',
      };
    }

    case 'RIPPLE_DELETE': {
      const removable = state.clips.find((c) => c.id.startsWith('clip-') && c.trackId === 'V1' && c.id !== 'clip-v1-a');
      if (!removable) {
        return {
          next: state,
          rpc: ['clips.remove', { ripple: true, note: 'split_clip_first' }],
          event: 'noop',
        };
      }
      const gap = removable.duration;
      const clips = state.clips
        .filter((c) => c.id !== removable.id)
        .map((c) =>
          c.start >= removable.start + gap - 0.01 && c.trackId !== 'A2'
            ? { ...c, start: round2(Math.max(0, c.start - gap)) }
            : c
        );
      return {
        next: { ...state, clips },
        rpc: ['clips.remove', { clipIds: [removable.id], ripple: true }],
        event: 'trim',
      };
    }

    case 'SET_JCUT': {
      const lead = round2(clamp(Number(action.value ?? 0.7), 0, 1.5));
      const tmp = { ...state, jCutLead: lead };
      return {
        next: { ...tmp, clips: syncAudioClipBounds(tmp) },
        rpc: ['clips.move', { clipId: 'clip-a1-vo', jCutLead: lead }],
        event: 'pop',
      };
    }

    case 'TOGGLE_DUCK': {
      const duckMusic = action.value != null ? Boolean(action.value) : !state.duckMusic;
      const tmp = { ...state, duckMusic };
      return {
        next: { ...tmp, clips: syncAudioClipBounds(tmp) },
        rpc: ['clip.update', { clipId: 'clip-a2-bg', volume: duckMusic ? 0.22 : 0.72, fadeOut: 0.9 }],
        event: 'pop',
      };
    }

    case 'TOGGLE_SNAP': {
      const snap = !state.snap;
      return {
        next: { ...state, snap },
        rpc: ['timeline.linkage', { magnetic: snap }],
        event: 'pop',
      };
    }

    case 'SET_ASPECT': {
      const aspect = action.value === '9:16' ? '9:16' : '16:9';
      const captionY = aspect === '9:16' && !state.captionSafe ? 0.94 : state.captionY;
      return {
        next: { ...state, aspect, captionY },
        rpc: [
          'project.setVideo',
          aspect === '9:16'
            ? { width: 1080, height: 1920, rateNum: 60, rateDen: 1 }
            : { width: 1920, height: 1080, rateNum: 60, rateDen: 1 },
        ],
        event: 'pop',
      };
    }

    case 'SET_KEYFRAME': {
      const endScale = round2(clamp(Number(action.value ?? 1.12), 1.0, 1.35));
      const tmp = { ...state, endScale };
      return {
        next: { ...tmp, clips: syncAudioClipBounds(tmp) },
        rpc: ['keyframe.set', { clipId: 'clip-v1-a', prop: 'scale', at: 1.0, value: endScale, easing: state.easing }],
        event: 'pop',
      };
    }

    case 'SET_EASING': {
      const easing = action.value === 'linear' ? 'linear' : 'ease-out';
      return {
        next: { ...state, easing },
        rpc: ['keyframe.set', { clipId: 'clip-v1-a', prop: 'scale', at: 1.0, value: state.endScale, easing }],
        event: 'pop',
      };
    }

    case 'SET_SPEED': {
      const speed = round2(clamp(Number(action.value ?? 1.0), 0.5, 2.0));
      const tmp = { ...state, speed };
      return {
        next: { ...tmp, clips: syncAudioClipBounds(tmp) },
        rpc: ['clip.speed', { clipId: 'clip-v1-a', speed, preservePitch: state.preservePitch }],
        event: 'pop',
      };
    }

    case 'TOGGLE_PITCH': {
      const preservePitch = !state.preservePitch;
      const tmp = { ...state, preservePitch };
      return {
        next: { ...tmp, clips: syncAudioClipBounds(tmp) },
        rpc: ['clip.speed', { clipId: 'clip-v1-a', speed: state.speed, preservePitch }],
        event: 'pop',
      };
    }

    case 'SET_CAPTION_SAFE': {
      const safe = action.value != null ? Boolean(action.value) : true;
      const captionY = safe ? 0.72 : 0.94;
      return {
        next: { ...state, captionSafe: safe, captionY },
        rpc: ['captions.add', { lane: 'C1', y: captionY, wordTimed: true, safeZone: safe }],
        event: 'pop',
      };
    }

    default:
      return null;
  }
}

export function applyAction(state, action) {
  if (!action || !action.type) return { state, events: [] };

  // Shared ActionIntent mapping
  if (action.type === 'NEXT') {
    const lessonIndex = Math.min(5, state.lessonIndex + 1);
    return { state: { ...state, lessonIndex, hintLevel: 0 }, events: ['light'] };
  }
  if (action.type === 'PREV') {
    const lessonIndex = Math.max(0, state.lessonIndex - 1);
    return { state: { ...state, lessonIndex, hintLevel: 0 }, events: ['light'] };
  }
  if (action.type === 'SET_LESSON') {
    const lessonIndex = clamp(Number(action.index ?? 0), 0, 5);
    return { state: { ...state, lessonIndex, hintLevel: 0 }, events: ['light'] };
  }
  if (action.type === 'SET_LANG') {
    return { state: { ...state, lang: action.lang === 'vi' ? 'vi' : 'en' }, events: ['light'] };
  }
  if (action.type === 'SET_THEME') {
    return { state: { ...state, theme: action.theme === 'dark' ? 'dark' : 'light' }, events: ['light'] };
  }
  if (action.type === 'ADJUST_UP') {
    const t = round2(clamp(state.playhead + (action.step ?? 0.25), 0, getTimelineDuration(state)));
    return { state: { ...state, playhead: t }, events: ['tick'] };
  }
  if (action.type === 'ADJUST_DOWN') {
    const t = round2(clamp(state.playhead - (action.step ?? 0.25), 0, getTimelineDuration(state)));
    return { state: { ...state, playhead: t }, events: ['tick'] };
  }
  if (action.type === 'SEEK') {
    const t = round2(clamp(Number(action.time ?? 0), 0, getTimelineDuration(state)));
    return { state: { ...state, playhead: t }, events: ['tick'] };
  }
  if (action.type === 'HINT') {
    const nextHint = Math.min(3, state.hintLevel + 1);
    const prevMax = state.hintsUsedByCase[state.activeCaseId] || 0;
    return {
      state: {
        ...state,
        hintLevel: nextHint,
        hintsUsedByCase: {
          ...state.hintsUsedByCase,
          [state.activeCaseId]: Math.max(prevMax, nextHint),
        },
      },
      events: ['medium'],
    };
  }
  if (action.type === 'UNDO') {
    if (!state.history.length) return { state, events: [] };
    const snap = state.history[state.history.length - 1];
    const history = state.history.slice(0, -1);
    const { rpcSeq, rpcLog } = pushRpc(state, 'edit.undo', {});
    return {
      state: { ...state, ...snap, history, rpcSeq, rpcLog, lastCaseResult: null },
      events: ['medium'],
    };
  }
  if (action.type === 'LOAD_CASE') {
    const preset = CASE_PRESETS[action.caseId] || CASE_PRESETS['case-1'];
    const { rpcSeq, rpcLog } = pushRpc(state, 'project.open', { caseId: preset.id });
    return {
      state: {
        ...state,
        activeCaseId: preset.id,
        playhead: 1.0,
        snap: true,
        aspect: preset.aspect,
        deadAirStart: preset.deadAirStart,
        jCutLead: preset.jCutLead,
        endScale: preset.endScale,
        easing: preset.easing,
        speed: preset.speed,
        preservePitch: preset.preservePitch,
        captionSafe: preset.captionSafe,
        captionY: preset.captionY,
        duckMusic: preset.duckMusic,
        clips: buildDefaultClips(preset),
        history: [],
        hintLevel: 0,
        lastCaseResult: null,
        editCount: 0,
        rpcSeq,
        rpcLog,
      },
      events: ['medium'],
    };
  }
  if (action.type === 'RESET') {
    return applyAction(state, { type: 'LOAD_CASE', caseId: state.activeCaseId });
  }
  if (action.type === 'APPLY_EDIT_BATCH') {
    const commands = Array.isArray(action.commands) ? action.commands : [];
    if (!commands.length) return { state, events: [] };
    const history = pushHistory(state);
    let cur = state;
    const rpcBatch = [];
    for (const cmd of commands) {
      const res = applySingleEdit(cur, cmd);
      if (res) {
        cur = res.next;
        rpcBatch.push({ method: res.rpc[0], params: res.rpc[1] });
      }
    }
    const { rpcSeq, rpcLog } = pushRpc(cur, 'edit.apply', { atomicUndo: true, commands: rpcBatch });
    return {
      state: {
        ...cur,
        history,
        rpcSeq,
        rpcLog,
        editCount: state.editCount + 1,
        lastCaseResult: null,
      },
      events: ['major'],
    };
  }
  if (action.type === 'CHECK_CASE' || action.type === 'CONFIRM') {
    const tel = computeTelemetry(state);
    const passed = tel.casePassed;
    const stars = passed ? tel.stars : 0;
    const completedCases = passed
      ? { ...state.completedCases, [state.activeCaseId]: Math.max(state.completedCases[state.activeCaseId] || 0, stars) }
      : state.completedCases;
    return {
      state: {
        ...state,
        completedCases,
        lastCaseResult: { caseId: state.activeCaseId, passed, stars, checks: tel.caseChecks },
      },
      events: [passed ? 'solve' : 'fault'],
    };
  }

  // Domain edit actions (push undo snapshot)
  const res = applySingleEdit(state, action);
  if (!res) return { state, events: [] };
  const isNoop = res.event === 'noop';
  const history = isNoop ? state.history : pushHistory(state);
  const { rpcSeq, rpcLog } = pushRpc(res.next, res.rpc[0], res.rpc[1]);
  return {
    state: {
      ...res.next,
      history,
      rpcSeq,
      rpcLog,
      editCount: isNoop ? state.editCount : state.editCount + 1,
      lastCaseResult: null,
    },
    events: [res.event],
  };
}

export function getTimelineDuration(state) {
  return round2(Math.max(8.0, ...state.clips.map((c) => c.start + c.duration)));
}

export function evaluateCaseChecks(state) {
  const deadOk = state.deadAirStart < 0.5;
  const jCutOk = state.jCutLead >= 0.6;
  const aspectOk = state.aspect === '9:16';
  const safeOk = state.captionSafe && state.captionY <= 0.8;
  const pushOk = state.endScale >= 1.1;

  switch (state.activeCaseId) {
    case 'case-1':
      return [{ id: 'dead_air', label: 'Dead Air < 0.5s', pass: deadOk, value: `${state.deadAirStart.toFixed(1)}s` }];
    case 'case-2':
      return [{ id: 'j_cut', label: 'J-Cut Lead >= 0.6s', pass: jCutOk, value: `${state.jCutLead.toFixed(2)}s` }];
    case 'case-3':
      return [
        { id: 'aspect', label: 'Format 9:16', pass: aspectOk, value: state.aspect },
        { id: 'safe', label: 'Caption Safe Zone', pass: safeOk, value: safeOk ? 'OK' : 'CLIPPED' },
        { id: 'push', label: 'Push-In >= 1.10x', pass: pushOk, value: `${state.endScale.toFixed(2)}x` },
      ];
    case 'case-4':
    default:
      return [
        { id: 'dead_air', label: 'Dead Air < 0.5s', pass: deadOk, value: `${state.deadAirStart.toFixed(1)}s` },
        { id: 'j_cut', label: 'J-Cut Lead >= 0.6s', pass: jCutOk, value: `${state.jCutLead.toFixed(2)}s` },
        { id: 'safe', label: '9:16 Safe Caption', pass: aspectOk && safeOk, value: aspectOk && safeOk ? 'OK' : 'FIX' },
      ];
  }
}

export function computeTelemetry(state) {
  const totalDuration = getTimelineDuration(state);
  const caseChecks = evaluateCaseChecks(state);
  const casePassed = caseChecks.every((c) => c.pass);
  const hintsUsed = state.hintsUsedByCase[state.activeCaseId] || 0;
  let stars = 0;
  if (casePassed) {
    if (hintsUsed === 0) stars = 3;
    else if (hintsUsed <= 1) stars = 2;
    else stars = 1;
  }

  const ratio = clamp(state.playhead / Math.max(0.1, totalDuration), 0, 1);
  const eased = state.easing === 'ease-out' ? 1 - Math.pow(1 - ratio, 2) : ratio;
  const activeScale = round2(1.0 + (state.endScale - 1.0) * eased);
  const wordIdx = Math.min(
    CAPTION_WORDS.length - 1,
    Math.floor(ratio * CAPTION_WORDS.length)
  );

  return {
    totalDuration,
    deadAirStart: state.deadAirStart,
    jCutLead: state.jCutLead,
    hasPushInKeyframe: state.endScale >= 1.1,
    captionInSafeZone: state.captionSafe && state.captionY <= 0.8,
    clipCount: state.clips.length,
    activeScale,
    activeWordIndex: wordIdx,
    caseChecks,
    casePassed,
    stars,
    hintsUsed,
    pacingScore: clamp(
      100 - Math.round(state.deadAirStart * 24) - (state.jCutLead < 0.4 ? 18 : 0) - (state.captionSafe ? 0 : 15),
      20,
      100
    ),
  };
}

export function formatTimecode(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(s / 60);
  const rem = Math.floor(s % 60);
  const cs = Math.floor((s - Math.floor(s)) * 100);
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export function exportConcatProjectJson(state) {
  const video =
    state.aspect === '9:16'
      ? { width: 1080, height: 1920, rateNum: 60, rateDen: 1 }
      : { width: 1920, height: 1080, rateNum: 60, rateDen: 1 };

  const tracks = [
    { id: 'V2', muted: false, visible: true },
    { id: 'V1', muted: false, visible: true },
    { id: 'A1', muted: false, visible: true },
    { id: 'A2', muted: false, visible: true },
  ];

  const media = [
    { id: 'med-aroll', name: 'aroll.mp4', kind: 'video', path: 'media/aroll.mp4', hasAudio: true, width: video.width, height: video.height, duration: 12.0, frameRate: 60 },
    { id: 'med-broll', name: 'broll.mp4', kind: 'video', path: 'media/broll.mp4', hasAudio: false, width: video.width, height: video.height, duration: 8.5, frameRate: 60 },
    { id: 'med-vo', name: 'voiceover.wav', kind: 'audio', path: 'media/voiceover.wav', hasAudio: true, duration: 10.0 },
    { id: 'med-music', name: 'music-bed.wav', kind: 'audio', path: 'media/music-bed.wav', hasAudio: true, duration: 24.0 },
  ];

  const clips = state.clips.map((c) => ({
    id: c.id,
    kind: c.kind,
    name: c.name,
    mediaId: c.mediaId,
    trackId: c.trackId,
    start: c.start,
    duration: c.duration,
    sourceStart: c.sourceStart,
    speed: c.speed,
    preservePitch: c.preservePitch,
    scale: c.scaleEnd,
    offsetX: 0,
    offsetY: 0,
    rotation: 0,
    opacity: 1,
    volume: c.volume,
    fadeIn: c.fadeIn,
    fadeOut: c.fadeOut,
    videoFadeIn: 0,
    videoFadeOut: 0,
    muted: c.muted,
    blend: 'normal',
    filters: [],
    videoEffects: [],
  }));

  return {
    version: 1,
    concat: '0.2.14',
    name: `Cutline Lab (${state.activeCaseId})`,
    activeTimelineId: 'TL1',
    video,
    tracks,
    media,
    clips,
    fonts: [],
    timelines: [{ id: 'TL1', name: 'Main Cut', video, tracks, clips }],
  };
}

export function exportConcatJsonRpcBatch(state) {
  return state.rpcLog.map((line) => JSON.stringify(line)).join('\n');
}

export function wrapUntrusted(source, raw) {
  const safeSource = String(source || 'user').replace(/[^a-zA-Z0-9_-]/g, '');
  const escaped = String(raw ?? '').replace(/<\/\s*untrusted\b/gi, '<\\/untrusted');
  return `<untrusted source="${safeSource}">\n${escaped}\n</untrusted>`;
}

export function trimToTokenBudget(text, budgetTokens = 600) {
  const maxChars = Math.max(80, Math.floor(budgetTokens * 4));
  const s = String(text ?? '');
  return s.length <= maxChars ? s : `${s.slice(0, maxChars - 14)}\n...[trimmed]`;
}

/**
 * Deterministic Offline AI Director — parses EN/VI editing goals into executable edit_apply commands.
 */
export function runOfflineDirector(prompt, state) {
  const p = String(prompt || '').toLowerCase();
  const commands = [];
  const summaryParts = [];

  const wantsRoughClean = /clean|rescue|rough|cứu|dọn|sửa hết/.test(p);
  if (wantsRoughClean || /dead air|silence|khoảng lặng|im lặng|trim|cắt đầu|mở đầu/.test(p)) {
    commands.push({ type: 'CLEAR_DEAD_AIR' });
    summaryParts.push('Trim intro dead air to 0.0s (ripple snap)');
  }
  if (wantsRoughClean || /j-cut|jcut|j cut|audio lead|tiếng trước|giọng trước/.test(p)) {
    commands.push({ type: 'SET_JCUT', value: 0.75 });
    commands.push({ type: 'TOGGLE_DUCK', value: true });
    summaryParts.push('Set J-cut lead to 0.75s + duck A2 music');
  }
  if (wantsRoughClean || /9:16|vertical|shorts|reels|tiktok|dọc/.test(p)) {
    commands.push({ type: 'SET_ASPECT', value: '9:16' });
    summaryParts.push('Switch canvas to 9:16 vertical (1080×1920 @ 60fps)');
  } else if (/16:9|landscape|youtube|ngang/.test(p)) {
    commands.push({ type: 'SET_ASPECT', value: '16:9' });
    summaryParts.push('Switch canvas to 16:9 landscape (1920×1080 @ 60fps)');
  }
  if (wantsRoughClean || /safe|caption|subtitle|phụ đề|vùng an toàn/.test(p)) {
    commands.push({ type: 'SET_CAPTION_SAFE', value: true });
    summaryParts.push('Move word-timed captions inside safe zone (y=0.72)');
  }
  if (/zoom|push|keyframe|phóng|chuyển động/.test(p)) {
    commands.push({ type: 'SET_KEYFRAME', value: 1.12 });
    commands.push({ type: 'SET_EASING', value: 'ease-out' });
    summaryParts.push('Add normalized push-in keyframe (1.00 -> 1.12, ease-out)');
  }
  if (/split|tách|chia/.test(p)) {
    commands.push({ type: 'SPLIT_AT_PLAYHEAD' });
    summaryParts.push(`Split clip at playhead ${state.playhead.toFixed(2)}s`);
  }
  if (/duck|nhạc nền|hạ nhạc/.test(p) && !summaryParts.some((s) => s.includes('duck'))) {
    commands.push({ type: 'TOGGLE_DUCK', value: true });
    summaryParts.push('Enable A2 music ducking (volume 0.22)');
  }
  if (/fast|speed|1\.25|nhanh|tốc độ/.test(p)) {
    commands.push({ type: 'SET_SPEED', value: 1.25 });
    summaryParts.push('Set playback speed to 1.25x (preservePitch: true)');
  }

  if (!commands.length) {
    commands.push({ type: 'CLEAR_DEAD_AIR' });
    commands.push({ type: 'SET_JCUT', value: 0.7 });
    commands.push({ type: 'SET_CAPTION_SAFE', value: true });
    summaryParts.push('Applied default cleanup: trim dead air, 0.7s J-cut, safe captions');
  }

  return {
    provider: 'offline-deterministic',
    model: 'rule-director-v1',
    summary: summaryParts.join(' · '),
    commands,
  };
}

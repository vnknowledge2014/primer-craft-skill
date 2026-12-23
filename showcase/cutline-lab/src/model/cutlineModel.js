/**
 * Pure zero-DOM domain model for Cutline Lab v2.0 (Standalone Web NLE).
 * Unified 16-tool contract shared between the UI and AI Director (gemma4:31b-cloud).
 * Zero browser/DOM imports — runs identically in Vite and `node --test`.
 */

export const MAX_UNDO_HISTORY = 40;
export const MAX_TOOL_ROUNDS = 5;

export const DEFAULT_CAPTION_CUES = [
  { start: 0.0, end: 0.85, word: 'Cutline' },
  { start: 0.85, end: 1.55, word: 'edits' },
  { start: 1.55, end: 2.3, word: 'real' },
  { start: 2.3, end: 3.1, word: 'video' },
  { start: 3.1, end: 3.9, word: 'inside' },
  { start: 3.9, end: 4.7, word: 'your' },
  { start: 4.7, end: 5.55, word: 'browser' },
  { start: 5.55, end: 6.4, word: 'with' },
  { start: 6.4, end: 7.25, word: 'Gemma4' },
  { start: 7.25, end: 8.2, word: 'Vision.' },
];

export const DEFAULT_MEDIA_ASSETS = [
  { id: 'med-aroll', name: 'studio-aroll (demo)', kind: 'video', duration: 12.0, width: 1280, height: 720, fps: 30, source: 'demo' },
  { id: 'med-broll', name: 'studio-broll (demo)', kind: 'video', duration: 8.5, width: 1280, height: 720, fps: 30, source: 'demo' },
  { id: 'med-vo', name: 'voice-cadence (synth)', kind: 'audio', duration: 10.0, width: 0, height: 0, fps: 0, source: 'demo' },
  { id: 'med-music', name: 'ambient-bed (synth)', kind: 'audio', duration: 24.0, width: 0, height: 0, fps: 0, source: 'demo' },
];

export const LUT_PRESETS = ['studio', 'archival', 'teal-orange', 'noir', 'portra'];
export const TRANSITION_PRESETS = ['cut', 'dissolve', 'wipe', 'zoom', 'dip-black'];
export const ASPECT_PRESETS = ['16:9', '9:16', '1:1'];
export const CUTOUT_MODES = ['off', 'chroma', 'ai-matte'];

export const NLE_TOOL_NAMES = [
  'timeline_read',
  'media_probe',
  'clip_add',
  'clips_split',
  'clip_trim',
  'clips_move',
  'clips_remove',
  'clip_transform',
  'clip_speed',
  'keyframe_set',
  'effect_apply',
  'audio_mix',
  'captions_add',
  'project_set_video',
  'preview_frame',
  'export_start',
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

export function getDefaultEffects() {
  return {
    lut: 'studio',
    exposure: 0,
    contrast: 1.0,
    saturation: 1.0,
    vignette: 0.15,
    transition: 'dissolve',
    transitionDur: 0.5,
    cutoutMode: 'off',
    chromaColor: '#1d5a42',
    chromaTolerance: 0.28,
  };
}

export function getDefaultTransform() {
  return { offsetX: 0, offsetY: 0, rotation: 0, opacity: 1.0 };
}

function snapshotEditable(state) {
  return {
    playhead: state.playhead,
    snap: state.snap,
    aspect: state.aspect,
    fps: state.fps,
    deadAirStart: state.deadAirStart,
    jCutLead: state.jCutLead,
    endScale: state.endScale,
    easing: state.easing,
    speed: state.speed,
    preservePitch: state.preservePitch,
    captionSafe: state.captionSafe,
    captionY: state.captionY,
    captions: state.captions.map((c) => ({ ...c })),
    duckMusic: state.audioMix.duckMusic,
    audioMix: { ...state.audioMix },
    effects: { ...state.effects },
    transform: { ...state.transform },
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
      duration: 4.8,
      sourceStart: 1.0,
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
      duration: round2(v2Start + 4.8),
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
  return {
    lessonIndex: 0,
    activeCaseId: preset.id,
    lang: 'en',
    theme: 'light',
    playhead: 1.2,
    snap: true,
    aspect: preset.aspect,
    fps: 30,
    deadAirStart: preset.deadAirStart,
    jCutLead: preset.jCutLead,
    endScale: preset.endScale,
    easing: preset.easing,
    speed: preset.speed,
    preservePitch: preset.preservePitch,
    captionSafe: preset.captionSafe,
    captionY: preset.captionY,
    captions: DEFAULT_CAPTION_CUES.map((c) => ({ ...c })),
    duckMusic: preset.duckMusic,
    audioMix: {
      voiceIsolation: false,
      duckMusic: preset.duckMusic,
      voiceGain: 1.0,
      musicGain: preset.duckMusic ? 0.22 : 0.72,
    },
    effects: getDefaultEffects(),
    transform: getDefaultTransform(),
    mediaAssets: DEFAULT_MEDIA_ASSETS.map((m) => ({ ...m })),
    clips: buildDefaultClips(preset),
    nextClipNum: 10,
    history: [],
    rpcSeq: 1,
    rpcLog: [
      {
        tool: 'timeline_read',
        id: 1,
        args: { mode: 'standalone-web-nle' },
      },
    ],
    hintLevel: 0,
    hintsUsedByCase: {},
    completedCases: {},
    lastCaseResult: null,
    editCount: 0,
    pendingSideEffect: null,
  };
}

function pushLog(state, tool, args) {
  const seq = state.rpcSeq + 1;
  const entry = { tool, id: seq, args };
  return { rpcSeq: seq, rpcLog: [...state.rpcLog.slice(-19), entry] };
}

function pushHistory(state) {
  return [...state.history.slice(-(MAX_UNDO_HISTORY - 1)), snapshotEditable(state)];
}

function syncBounds(state) {
  const v2 = state.clips.find((c) => c.trackId === 'V2');
  const v2Start = v2 ? v2.start : 2.8;
  const a1Start = round2(Math.max(0, v2Start - state.jCutLead));
  const totalDur = Math.max(
    6.0,
    ...state.clips.filter((c) => c.trackId !== 'A2').map((c) => c.start + c.duration)
  );
  const musicVol = state.audioMix.duckMusic ? 0.22 : state.audioMix.musicGain;
  return state.clips.map((c) => {
    if (c.id === 'clip-a1-vo') return { ...c, start: a1Start, volume: state.audioMix.voiceGain };
    if (c.id === 'clip-a2-bg') return { ...c, duration: round2(totalDur), volume: round2(musicVol) };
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
        ? clamp(Number(action.amount), 0.2, state.deadAirStart > 0 ? state.deadAirStart : 2.0)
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
        next: { ...tmp, clips: syncBounds(tmp), playhead: round2(Math.max(0.1, state.playhead - (state.snap ? cutAmt * 0.5 : 0))) },
        log: ['clip_trim', { clipId: 'clip-v1-a', edge: 'start', delta: round2(cutAmt), ripple: state.snap }],
        event: 'trim',
      };
    }

    case 'CLEAR_DEAD_AIR': {
      const cutAmt = state.deadAirStart;
      if (cutAmt <= 0.05) return null;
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
        next: { ...tmp, clips: syncBounds(tmp), playhead: 0.2 },
        log: ['clip_trim', { clipId: 'clip-v1-a', sourceStart: round2(cutAmt), ripple: true }],
        event: 'trim',
      };
    }

    case 'TRIM_RIGHT_W': {
      const maxEnd = Math.max(...state.clips.filter((c) => c.trackId !== 'A2').map((c) => c.start + c.duration));
      const nextClips = state.clips.map((c) => {
        if (c.trackId === 'V2' && c.duration > 2.2) return { ...c, duration: round2(Math.max(2.0, c.duration - 0.8)) };
        if (c.trackId === 'A2') return { ...c, duration: round2(Math.max(4.0, maxEnd - 0.8)) };
        return c;
      });
      return {
        next: { ...state, clips: nextClips },
        log: ['clip_trim', { clipId: 'clip-v2-b', edge: 'end', delta: -0.8 }],
        event: 'trim',
      };
    }

    case 'SPLIT_AT_PLAYHEAD': {
      const t = round2(action.at != null ? Number(action.at) : state.playhead);
      const target =
        state.clips.find((c) => c.trackId === 'V1' && t > c.start + 0.3 && t < c.start + c.duration - 0.3) ||
        state.clips.find((c) => c.kind === 'video' && t > c.start + 0.3 && t < c.start + c.duration - 0.3);
      if (!target) {
        return { next: state, log: ['clips_split', { at: t, status: 'skipped_near_edge' }], event: 'noop' };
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
        log: ['clips_split', { clipIds: [target.id], at: t }],
        event: 'split',
      };
    }

    case 'ADD_CLIP': {
      const asset = action.asset || {};
      const id = `clip-${state.nextClipNum}`;
      const trackId = asset.kind === 'audio' ? 'A1' : action.trackId || 'V2';
      const trackEnd = Math.max(
        0,
        ...state.clips.filter((c) => c.trackId === trackId).map((c) => c.start + c.duration)
      );
      const dur = round2(clamp(Number(asset.duration ?? 4.0), 0.8, 60));
      const newClip = {
        id,
        trackId,
        kind: asset.kind === 'audio' ? 'audio' : 'video',
        name: String(asset.name || 'Imported Clip').slice(0, 28),
        mediaId: String(asset.id || `med-${state.nextClipNum}`),
        start: action.start != null ? round2(Math.max(0, Number(action.start))) : round2(trackEnd),
        duration: dur,
        sourceStart: 0,
        speed: 1.0,
        preservePitch: true,
        scaleStart: 1.0,
        scaleEnd: state.endScale,
        muted: false,
        volume: asset.kind === 'audio' ? 0.9 : 0.6,
        fadeIn: 0.1,
        fadeOut: 0.15,
      };
      const mediaAssets =
        asset.id && !state.mediaAssets.some((m) => m.id === asset.id)
          ? [...state.mediaAssets, { ...asset }]
          : state.mediaAssets;
      const tmp = { ...state, clips: [...state.clips, newClip], mediaAssets, nextClipNum: state.nextClipNum + 1 };
      return {
        next: { ...tmp, clips: syncBounds(tmp) },
        log: ['clip_add', { clipId: id, trackId, mediaId: newClip.mediaId, duration: dur }],
        event: 'pop',
      };
    }

    case 'RIPPLE_DELETE':
    case 'REMOVE_CLIP': {
      const removable = action.clipId
        ? state.clips.find((c) => c.id === action.clipId)
        : state.clips.find((c) => c.id.startsWith('clip-') && c.trackId === 'V1' && c.id !== 'clip-v1-a');
      if (!removable) {
        return { next: state, log: ['clips_remove', { ripple: true, note: 'split_clip_first' }], event: 'noop' };
      }
      const gap = removable.duration;
      const ripple = action.ripple !== false;
      const clips = state.clips
        .filter((c) => c.id !== removable.id)
        .map((c) =>
          ripple && c.start >= removable.start + gap - 0.01 && c.trackId !== 'A2'
            ? { ...c, start: round2(Math.max(0, c.start - gap)) }
            : c
        );
      return {
        next: { ...state, clips },
        log: ['clips_remove', { clipIds: [removable.id], ripple }],
        event: 'trim',
      };
    }

    case 'SET_JCUT': {
      const lead = round2(clamp(Number(action.value ?? 0.7), 0, 1.5));
      const tmp = { ...state, jCutLead: lead };
      return {
        next: { ...tmp, clips: syncBounds(tmp) },
        log: ['clips_move', { clipId: 'clip-a1-vo', jCutLead: lead }],
        event: 'pop',
      };
    }

    case 'SET_AUDIO_MIX': {
      const nextMix = {
        ...state.audioMix,
        ...(action.voiceIsolation != null ? { voiceIsolation: Boolean(action.voiceIsolation) } : {}),
        ...(action.duckMusic != null ? { duckMusic: Boolean(action.duckMusic) } : {}),
        ...(action.voiceGain != null ? { voiceGain: round2(clamp(Number(action.voiceGain), 0, 1.5)) } : {}),
        ...(action.musicGain != null ? { musicGain: round2(clamp(Number(action.musicGain), 0, 1.0)) } : {}),
      };
      const tmp = { ...state, duckMusic: nextMix.duckMusic, audioMix: nextMix };
      return {
        next: { ...tmp, clips: syncBounds(tmp) },
        log: ['audio_mix', nextMix],
        event: 'pop',
      };
    }

    case 'TOGGLE_DUCK': {
      const duckMusic = action.value != null ? Boolean(action.value) : !state.audioMix.duckMusic;
      return applySingleEdit(state, { type: 'SET_AUDIO_MIX', duckMusic });
    }

    case 'TOGGLE_SNAP': {
      const snap = !state.snap;
      return { next: { ...state, snap }, log: ['clips_move', { magneticSnap: snap }], event: 'pop' };
    }

    case 'SET_ASPECT': {
      const aspect = ASPECT_PRESETS.includes(action.value) ? action.value : '16:9';
      const fps = action.fps === 60 || action.fps === 30 ? action.fps : state.fps;
      const captionY = aspect === '9:16' && !state.captionSafe ? 0.94 : state.captionY;
      const dims = aspect === '9:16' ? { width: 1080, height: 1920 } : aspect === '1:1' ? { width: 1080, height: 1080 } : { width: 1920, height: 1080 };
      return {
        next: { ...state, aspect, fps, captionY },
        log: ['project_set_video', { ...dims, rateNum: fps, rateDen: 1 }],
        event: 'pop',
      };
    }

    case 'SET_KEYFRAME': {
      const endScale = round2(clamp(Number(action.value ?? 1.12), 1.0, 1.35));
      const easing = action.easing === 'linear' || action.easing === 'ease-out' ? action.easing : state.easing;
      const tmp = { ...state, endScale, easing };
      return {
        next: { ...tmp, clips: syncBounds(tmp) },
        log: ['keyframe_set', { clipId: 'clip-v1-a', prop: 'scale', at: 1.0, value: endScale, easing }],
        event: 'pop',
      };
    }

    case 'SET_EASING': {
      const easing = action.value === 'linear' ? 'linear' : 'ease-out';
      return {
        next: { ...state, easing },
        log: ['keyframe_set', { clipId: 'clip-v1-a', prop: 'scale', at: 1.0, value: state.endScale, easing }],
        event: 'pop',
      };
    }

    case 'SET_TRANSFORM': {
      const transform = {
        offsetX: round2(clamp(Number(action.offsetX ?? state.transform.offsetX), -0.5, 0.5)),
        offsetY: round2(clamp(Number(action.offsetY ?? state.transform.offsetY), -0.5, 0.5)),
        rotation: round2(clamp(Number(action.rotation ?? state.transform.rotation), -45, 45)),
        opacity: round2(clamp(Number(action.opacity ?? state.transform.opacity), 0.1, 1.0)),
      };
      return {
        next: { ...state, transform },
        log: ['clip_transform', transform],
        event: 'pop',
      };
    }

    case 'SET_EFFECT': {
      const patch = {};
      if (action.lut && LUT_PRESETS.includes(action.lut)) patch.lut = action.lut;
      if (action.exposure != null) patch.exposure = round2(clamp(Number(action.exposure), -1, 1));
      if (action.contrast != null) patch.contrast = round2(clamp(Number(action.contrast), 0.5, 1.8));
      if (action.saturation != null) patch.saturation = round2(clamp(Number(action.saturation), 0, 2.0));
      if (action.vignette != null) patch.vignette = round2(clamp(Number(action.vignette), 0, 0.8));
      if (action.transition && TRANSITION_PRESETS.includes(action.transition)) patch.transition = action.transition;
      if (action.transitionDur != null) patch.transitionDur = round2(clamp(Number(action.transitionDur), 0.1, 1.5));
      if (action.cutoutMode && CUTOUT_MODES.includes(action.cutoutMode)) patch.cutoutMode = action.cutoutMode;
      if (action.chromaColor) patch.chromaColor = String(action.chromaColor);
      if (action.chromaTolerance != null) patch.chromaTolerance = round2(clamp(Number(action.chromaTolerance), 0.05, 0.65));
      const effects = { ...state.effects, ...patch };
      return { next: { ...state, effects }, log: ['effect_apply', patch], event: 'pop' };
    }

    case 'SET_SPEED': {
      const speed = round2(clamp(Number(action.value ?? 1.0), 0.5, 2.0));
      const tmp = { ...state, speed };
      return {
        next: { ...tmp, clips: syncBounds(tmp) },
        log: ['clip_speed', { clipId: 'clip-v1-a', speed, preservePitch: state.preservePitch }],
        event: 'pop',
      };
    }

    case 'TOGGLE_PITCH': {
      const preservePitch = !state.preservePitch;
      const tmp = { ...state, preservePitch };
      return {
        next: { ...tmp, clips: syncBounds(tmp) },
        log: ['clip_speed', { clipId: 'clip-v1-a', speed: state.speed, preservePitch }],
        event: 'pop',
      };
    }

    case 'SET_CAPTIONS': {
      const cues = Array.isArray(action.cues) && action.cues.length
        ? action.cues.map((c) => ({ start: round2(Number(c.start) || 0), end: round2(Number(c.end) || 0.5), word: String(c.word || '') }))
        : state.captions;
      const safe = action.safe != null ? Boolean(action.safe) : state.captionSafe;
      const captionY = action.y != null ? round2(clamp(Number(action.y), 0.15, 0.95)) : safe ? 0.72 : 0.94;
      return {
        next: { ...state, captions: cues, captionSafe: safe, captionY },
        log: ['captions_add', { count: cues.length, y: captionY, safeZone: safe }],
        event: 'pop',
      };
    }

    case 'SET_CAPTION_SAFE': {
      const safe = action.value != null ? Boolean(action.value) : true;
      const captionY = safe ? 0.72 : 0.94;
      return {
        next: { ...state, captionSafe: safe, captionY },
        log: ['captions_add', { y: captionY, wordTimed: true, safeZone: safe }],
        event: 'pop',
      };
    }

    case 'REGISTER_MEDIA': {
      const asset = action.asset;
      if (!asset?.id) return null;
      const exists = state.mediaAssets.some((m) => m.id === asset.id);
      const mediaAssets = exists
        ? state.mediaAssets.map((m) => (m.id === asset.id ? { ...m, ...asset } : m))
        : [...state.mediaAssets, { ...asset }];
      return { next: { ...state, mediaAssets }, log: ['media_probe', { id: asset.id, name: asset.name }], event: 'pop' };
    }

    case 'REQUEST_EXPORT': {
      return {
        next: { ...state, pendingSideEffect: 'export' },
        log: ['export_start', { format: action.format || 'mp4', aspect: state.aspect }],
        event: 'medium',
      };
    }

    default:
      return null;
  }
}

/**
 * Execute one named tool from the 16-tool unified Web NLE contract.
 */
export function executeToolCall(state, toolName, args = {}) {
  switch (toolName) {
    case 'timeline_read':
      return { state, result: computeTelemetry(state) };
    case 'media_probe':
      return { state, result: state.mediaAssets };
    case 'preview_frame':
      return { state: { ...state, pendingSideEffect: 'preview' }, result: { ok: true } };
    case 'clip_add':
      return { state: applyAction(state, { type: 'ADD_CLIP', ...args }).state, result: { ok: true } };
    case 'clips_split':
      return { state: applyAction(state, { type: 'SPLIT_AT_PLAYHEAD', at: args.at }).state, result: { ok: true } };
    case 'clip_trim':
      return {
        state: applyAction(
          state,
          args.edge === 'end' ? { type: 'TRIM_RIGHT_W' } : { type: 'CLEAR_DEAD_AIR' }
        ).state,
        result: { ok: true },
      };
    case 'clips_move':
      return { state: applyAction(state, { type: 'SET_JCUT', value: args.jCutLead ?? args.value ?? 0.75 }).state, result: { ok: true } };
    case 'clips_remove':
      return { state: applyAction(state, { type: 'REMOVE_CLIP', clipId: args.clipId, ripple: args.ripple }).state, result: { ok: true } };
    case 'clip_transform':
      return { state: applyAction(state, { type: 'SET_TRANSFORM', ...args }).state, result: { ok: true } };
    case 'clip_speed':
      return { state: applyAction(state, { type: 'SET_SPEED', value: args.speed ?? args.value ?? 1.25 }).state, result: { ok: true } };
    case 'keyframe_set':
      return { state: applyAction(state, { type: 'SET_KEYFRAME', value: args.value ?? 1.12, easing: args.easing }).state, result: { ok: true } };
    case 'effect_apply':
      return { state: applyAction(state, { type: 'SET_EFFECT', ...args }).state, result: { ok: true } };
    case 'audio_mix':
      return { state: applyAction(state, { type: 'SET_AUDIO_MIX', ...args }).state, result: { ok: true } };
    case 'captions_add':
      return {
        state: applyAction(
          state,
          args.cues || args.y != null ? { type: 'SET_CAPTIONS', ...args } : { type: 'SET_CAPTION_SAFE', value: args.safe !== false }
        ).state,
        result: { ok: true },
      };
    case 'project_set_video':
      return { state: applyAction(state, { type: 'SET_ASPECT', value: args.aspect || args.value || '9:16', fps: args.fps }).state, result: { ok: true } };
    case 'export_start':
      return { state: applyAction(state, { type: 'REQUEST_EXPORT', format: args.format }).state, result: { ok: true } };
    default:
      return { state, result: { ok: false, error: `unknown tool: ${toolName}` } };
  }
}

export function applyAction(state, action) {
  if (!action || !action.type) return { state, events: [] };

  if (action.type === 'CLEAR_SIDE_EFFECT') {
    return { state: { ...state, pendingSideEffect: null }, events: [] };
  }
  if (action.type === 'NEXT') {
    return { state: { ...state, lessonIndex: Math.min(5, state.lessonIndex + 1), hintLevel: 0 }, events: ['light'] };
  }
  if (action.type === 'PREV') {
    return { state: { ...state, lessonIndex: Math.max(0, state.lessonIndex - 1), hintLevel: 0 }, events: ['light'] };
  }
  if (action.type === 'SET_LESSON') {
    return { state: { ...state, lessonIndex: clamp(Number(action.index ?? 0), 0, 5), hintLevel: 0 }, events: ['light'] };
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
        hintsUsedByCase: { ...state.hintsUsedByCase, [state.activeCaseId]: Math.max(prevMax, nextHint) },
      },
      events: ['medium'],
    };
  }
  if (action.type === 'UNDO') {
    if (!state.history.length) return { state, events: [] };
    const snap = state.history[state.history.length - 1];
    const history = state.history.slice(0, -1);
    const { rpcSeq, rpcLog } = pushLog(state, 'edit_undo', {});
    return { state: { ...state, ...snap, history, rpcSeq, rpcLog, lastCaseResult: null }, events: ['medium'] };
  }
  if (action.type === 'LOAD_CASE') {
    const preset = CASE_PRESETS[action.caseId] || CASE_PRESETS['case-1'];
    const { rpcSeq, rpcLog } = pushLog(state, 'project_open', { caseId: preset.id });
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
        audioMix: { ...state.audioMix, duckMusic: preset.duckMusic, musicGain: preset.duckMusic ? 0.22 : 0.72 },
        effects: getDefaultEffects(),
        transform: getDefaultTransform(),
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
    const summary = [];
    for (const cmd of commands) {
      if (!cmd) continue;
      if (cmd.tool) {
        const res = executeToolCall(cur, cmd.tool, cmd.args || cmd);
        cur = res.state;
        summary.push(cmd.tool);
      } else {
        const res = applySingleEdit(cur, cmd);
        if (res) {
          cur = res.next;
          summary.push(res.log[0]);
        }
      }
    }
    const { rpcSeq, rpcLog } = pushLog(cur, 'edit_apply', { atomicUndo: true, steps: summary });
    return {
      state: { ...cur, history, rpcSeq, rpcLog, editCount: state.editCount + 1, lastCaseResult: null },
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
      state: { ...state, completedCases, lastCaseResult: { caseId: state.activeCaseId, passed, stars, checks: tel.caseChecks } },
      events: [passed ? 'solve' : 'fault'],
    };
  }

  const res = applySingleEdit(state, action);
  if (!res) return { state, events: [] };
  const isNoop = res.event === 'noop';
  const history = isNoop ? state.history : pushHistory(state);
  const { rpcSeq, rpcLog } = pushLog(res.next, res.log[0], res.log[1]);
  return {
    state: { ...res.next, history, rpcSeq, rpcLog, editCount: isNoop ? state.editCount : state.editCount + 1, lastCaseResult: null },
    events: [res.event],
  };
}

export function getTimelineDuration(state) {
  return round2(Math.max(8.0, ...state.clips.map((c) => c.start + c.duration)));
}

export function getActiveCueIndex(state, time = state.playhead) {
  const cues = state.captions;
  if (!cues.length) return 0;
  const idx = cues.findIndex((c) => time >= c.start && time < c.end);
  if (idx !== -1) return idx;
  return time >= cues[cues.length - 1].end ? cues.length - 1 : 0;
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
  const stars = !casePassed ? 0 : hintsUsed === 0 ? 3 : hintsUsed <= 1 ? 2 : 1;

  const ratio = clamp(state.playhead / Math.max(0.1, totalDuration), 0, 1);
  const eased = state.easing === 'ease-out' ? 1 - Math.pow(1 - ratio, 2) : ratio;
  const activeScale = round2(1.0 + (state.endScale - 1.0) * eased);

  return {
    totalDuration,
    deadAirStart: state.deadAirStart,
    jCutLead: state.jCutLead,
    hasPushInKeyframe: state.endScale >= 1.1,
    captionInSafeZone: state.captionSafe && state.captionY <= 0.8,
    clipCount: state.clips.length,
    activeScale,
    activeWordIndex: getActiveCueIndex(state),
    lut: state.effects.lut,
    transition: state.effects.transition,
    cutoutMode: state.effects.cutoutMode,
    voiceIsolation: state.audioMix.voiceIsolation,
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

function formatSrtTime(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = Math.floor(s % 60);
  const ms = Math.floor((s - Math.floor(s)) * 1000);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

function parseSrtTime(stamp) {
  const m = String(stamp || '').trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
  if (!m) return 0;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000;
}

export function parseSrtToWordCues(srtText) {
  const blocks = String(srtText || '').replace(/\r/g, '').trim().split(/\n\s*\n/);
  const cues = [];
  for (const blk of blocks) {
    const lines = blk.split('\n').map((l) => l.trim()).filter(Boolean);
    const timeIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeIdx === -1) continue;
    const [rawA, rawB] = lines[timeIdx].split('-->');
    const start = parseSrtTime(rawA);
    const end = Math.max(start + 0.25, parseSrtTime(rawB));
    const words = lines.slice(timeIdx + 1).join(' ').split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    const step = (end - start) / words.length;
    words.forEach((word, i) => {
      cues.push({ start: round2(start + i * step), end: round2(start + (i + 1) * step), word });
    });
  }
  return cues;
}

export function exportCuesToSrt(cues) {
  const arr = Array.isArray(cues) ? cues : [];
  const groups = [];
  for (let i = 0; i < arr.length; i += 4) {
    const slice = arr.slice(i, i + 4);
    groups.push(
      `${groups.length + 1}\n${formatSrtTime(slice[0].start)} --> ${formatSrtTime(slice[slice.length - 1].end)}\n${slice.map((w) => w.word).join(' ')}`
    );
  }
  return groups.join('\n\n') + (groups.length ? '\n' : '');
}

export function exportProjectJson(state) {
  const dims = state.aspect === '9:16'
    ? { width: 1080, height: 1920 }
    : state.aspect === '1:1'
      ? { width: 1080, height: 1080 }
      : { width: 1920, height: 1080 };
  return {
    version: 2,
    engine: 'cutline-web-nle',
    license: 'MIT',
    name: `Cutline Lab (${state.activeCaseId})`,
    activeTimelineId: 'TL1',
    video: { ...dims, rateNum: state.fps, rateDen: 1 },
    effects: { ...state.effects },
    audioMix: { ...state.audioMix },
    transform: { ...state.transform },
    tracks: [
      { id: 'V2', muted: false, visible: true },
      { id: 'V1', muted: false, visible: true },
      { id: 'A1', muted: false, visible: true },
      { id: 'A2', muted: false, visible: true },
    ],
    media: state.mediaAssets,
    clips: state.clips,
    captions: state.captions,
    timelines: [{ id: 'TL1', name: 'Main Cut', video: { ...dims, rateNum: state.fps, rateDen: 1 }, clips: state.clips }],
  };
}

export function exportToolLogJsonl(state) {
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
 * Deterministic Offline AI Director — parses EN/VI editing intents into atomic tool calls.
 */
export function runOfflineDirector(prompt, state) {
  const p = String(prompt || '').toLowerCase();
  const commands = [];
  const summaryParts = [];

  const wantsRoughClean = /clean|rescue|rough|cứu|dọn|sửa hết/.test(p);
  if (wantsRoughClean || /dead air|silence|khoảng lặng|im lặng|trim|cắt đầu|mở đầu/.test(p)) {
    commands.push({ type: 'CLEAR_DEAD_AIR' });
    summaryParts.push('Trim intro dead air');
  }
  if (wantsRoughClean || /j-cut|jcut|j cut|audio lead|tiếng trước|giọng trước/.test(p)) {
    commands.push({ type: 'SET_JCUT', value: 0.75 });
    commands.push({ type: 'SET_AUDIO_MIX', duckMusic: true });
    summaryParts.push('J-cut 0.75s + duck A2');
  }
  if (/voice isolat|lọc giọng|khử ồn|noise/.test(p)) {
    commands.push({ type: 'SET_AUDIO_MIX', voiceIsolation: true });
    summaryParts.push('Enable voice isolation EQ');
  }
  if (wantsRoughClean || /9:16|vertical|shorts|reels|tiktok|dọc/.test(p)) {
    commands.push({ type: 'SET_ASPECT', value: '9:16' });
    summaryParts.push('Switch 9:16 vertical');
  } else if (/1:1|square|vuông/.test(p)) {
    commands.push({ type: 'SET_ASPECT', value: '1:1' });
    summaryParts.push('Switch 1:1 square');
  } else if (/16:9|landscape|youtube|ngang/.test(p)) {
    commands.push({ type: 'SET_ASPECT', value: '16:9' });
    summaryParts.push('Switch 16:9 landscape');
  }
  if (wantsRoughClean || /safe|caption|subtitle|phụ đề|vùng an toàn/.test(p)) {
    commands.push({ type: 'SET_CAPTION_SAFE', value: true });
    summaryParts.push('Safe-zone captions (y=0.72)');
  }
  if (/noir|black and white|đen trắng|monochrome/.test(p)) {
    commands.push({ type: 'SET_EFFECT', lut: 'noir', contrast: 1.25 });
    summaryParts.push('Apply Noir B&W LUT');
  } else if (/teal|orange|cinematic|điện ảnh|màu phim/.test(p)) {
    commands.push({ type: 'SET_EFFECT', lut: 'teal-orange', contrast: 1.12, saturation: 1.12 });
    summaryParts.push('Apply Teal-Orange cinematic LUT');
  } else if (/archival|vintage|ấm|warm|portra/.test(p)) {
    commands.push({ type: 'SET_EFFECT', lut: 'portra' });
    summaryParts.push('Apply Portra warm LUT');
  }
  if (/dissolve|fade|mờ dần/.test(p)) {
    commands.push({ type: 'SET_EFFECT', transition: 'dissolve' });
    summaryParts.push('Dissolve transition');
  } else if (/wipe|quét/.test(p)) {
    commands.push({ type: 'SET_EFFECT', transition: 'wipe' });
    summaryParts.push('Wipe transition');
  } else if (/dip|black/.test(p) && /trans|chuyển/.test(p)) {
    commands.push({ type: 'SET_EFFECT', transition: 'dip-black' });
    summaryParts.push('Dip-Black transition');
  }
  if (/chroma|green screen|phông xanh|tách nền|cutout/.test(p)) {
    commands.push({ type: 'SET_EFFECT', cutoutMode: 'chroma' });
    summaryParts.push('Enable real-time chroma key');
  }
  if (/zoom|push|keyframe|phóng|chuyển động/.test(p)) {
    commands.push({ type: 'SET_KEYFRAME', value: 1.12, easing: 'ease-out' });
    summaryParts.push('Push-in 1.00->1.12x ease-out');
  }
  if (/split|tách|chia/.test(p)) {
    commands.push({ type: 'SPLIT_AT_PLAYHEAD' });
    summaryParts.push(`Split at ${state.playhead.toFixed(2)}s`);
  }
  if (/export|render|xuất video|xuất mp4/.test(p)) {
    commands.push({ type: 'REQUEST_EXPORT', format: 'mp4' });
    summaryParts.push('Start client-side MP4 export');
  }

  if (!commands.length) {
    commands.push({ type: 'CLEAR_DEAD_AIR' });
    commands.push({ type: 'SET_JCUT', value: 0.7 });
    commands.push({ type: 'SET_CAPTION_SAFE', value: true });
    summaryParts.push('Default cleanup: trim dead air, 0.7s J-cut, safe captions');
  }

  return {
    provider: 'offline-deterministic',
    model: 'rule-director-v2',
    summary: summaryParts.join(' · '),
    commands,
  };
}

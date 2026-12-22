// Live 4-Skill IELTS Interactive Lab (launches Lesson 1 immediately above the fold)
import { escapeHtml, t, sparkBurstHtml } from './dom.js';
import { renderMascot } from './mascotSvg.js';
import { renderTask1ChartSvg, renderSkillRadarSvg } from './diagramsSvg.js';

function highlightEvidence(passage, evidence) {
  const safePassage = escapeHtml(passage || '');
  const ev = String(evidence || '').trim();
  if (!ev) return safePassage;
  const safeEv = escapeHtml(ev);
  const idx = safePassage.toLowerCase().indexOf(safeEv.toLowerCase());
  if (idx === -1) return safePassage;
  return (
    safePassage.slice(0, idx) +
    `<mark class="evidence-hit">${safePassage.slice(idx, idx + safeEv.length)}</mark>` +
    safePassage.slice(idx + safeEv.length)
  );
}

function getMascotCopy(uiState, lang) {
  if (uiState.feedback?.ok) {
    return lang === 'vi' ? 'Tuyệt vời! Bạn vừa ghi điểm chắc tay.' : 'Sharp recall! Keep the streak rolling.';
  }
  if (uiState.feedback && !uiState.feedback.ok) {
    return lang === 'vi' ? 'Chưa sao đâu — thử xem gợi ý nhé.' : 'Close one! Peek at a hint and try again.';
  }
  if (uiState.speakingListening || uiState.ttsPlaying) {
    return lang === 'vi' ? 'Đang nghe chăm chú đây...' : 'Listening closely with you...';
  }
  if (uiState.hintLevel > 0) {
    return lang === 'vi' ? `Gợi ý ${uiState.hintLevel}/3 đang mở.` : `Hint ${uiState.hintLevel}/3 unlocked.`;
  }
  return lang === 'vi' ? 'Sẵn sàng! Làm ngay bước này nhé.' : 'Jump right in — attempt first, check second.';
}

export function renderSkillsLab({
  lessons,
  coreState,
  radar,
  uiState,
  writingEstimate,
  lang,
}) {
  const list = Array.isArray(lessons) ? lessons : [];
  const lessonIdx = Math.max(0, Math.min(list.length - 1, Number(coreState.lessonIndex) || 0));
  const lesson = list[lessonIdx];
  if (!lesson) {
    return `<section class="card muted">${lang === 'vi' ? 'Đang tải bài học...' : 'Loading lessons...'}</section>`;
  }

  const steps = Array.isArray(lesson.steps) ? lesson.steps : [];
  const stepIdx = Math.max(0, Math.min(Math.max(0, steps.length - 1), Number(coreState.stepIndex) || 0));
  const step = steps[stepIdx] || {};
  const completedIds = new Set([
    ...(Array.isArray(coreState.confirmedLessons) ? coreState.confirmedLessons : []),
    ...Object.keys(coreState.completedLessons || {}),
  ]);
  const activeSkill = uiState.activeSkill || lesson.skill || 'listening';
  const hintLevel = Math.max(0, Math.min(3, Number(coreState.hintsUsed ?? uiState.hintLevel) || 0));
  const canUndo = Array.isArray(coreState.history) && coreState.history.length > 0;
  const ex = lesson.exercise || {};

  const mascotState = uiState.feedback?.ok
    ? 'celebrate'
    : uiState.feedback && !uiState.feedback.ok
      ? 'nudge'
      : uiState.ttsPlaying || uiState.speakingListening
        ? 'listening'
        : hintLevel > 0
          ? 'thinking'
          : 'idle';

  const chapterStrip = list.map((item, idx) => {
    const isCurrent = idx === lessonIdx;
    const isDone = completedIds.has(item.id);
    return `
      <button type="button" class="chapter-chip${isDone ? ' completed' : ''}" data-action="select-lesson" data-index="${idx}" aria-current="${isCurrent ? 'true' : 'false'}">
        <span class="chapter-num"><span>${escapeHtml(item.num || String(idx + 1).padStart(2, '0'))} · ${escapeHtml(item.cefr || '')}</span>${isDone ? '<span aria-label="done">✓</span>' : ''}</span>
        <span class="chapter-title">${escapeHtml(t(item.title, lang))}</span>
      </button>
    `;
  }).join('');

  const stepBar = steps.slice(0, 4).map((st, idx) => {
    const cls = idx === stepIdx ? 'active' : idx < stepIdx ? 'done' : '';
    return `
      <button type="button" class="step-seg ${cls}" data-action="select-step" data-step="${idx}">
        <span class="step-seg-track"></span>
        <span class="step-seg-label"><span class="mono">${idx + 1}.</span> ${escapeHtml(t(st.title, lang))}</span>
      </button>
    `;
  }).join('');

  const skillTabs = [
    { id: 'listening', en: 'Listening', vi: 'Nghe' },
    { id: 'speaking', en: 'Speaking', vi: 'Nói' },
    { id: 'reading', en: 'Reading', vi: 'Đọc' },
    { id: 'writing', en: 'Writing', vi: 'Viết' },
  ].map((sk) => `
    <button type="button" role="tab" class="skill-tab" data-action="select-skill" data-skill="${sk.id}" aria-selected="${activeSkill === sk.id ? 'true' : 'false'}">${lang === 'vi' ? sk.vi : sk.en}</button>
  `).join('');

  const listening = ex.listening || {};
  const speaking = ex.speaking || {};
  const reading = ex.reading || {};
  const writing = ex.writing || {};

  let skillPanelHtml = '';
  if (activeSkill === 'listening') {
    const opts = Array.isArray(listening.options) ? listening.options : [];
    const selected = uiState.listenChoice;
    const checked = uiState.listenChecked;
    const accent = uiState.listenAccent || listening.accent || 'en-GB';
    const rate = Number(uiState.listenRate) || 1.0;

    const hints = [listening.hint1, listening.hint2, listening.hint3]
      .slice(0, hintLevel)
      .filter(Boolean)
      .map((h, i) => `<div class="hint-box"><strong>${lang === 'vi' ? `Gợi ý ${i + 1}/3` : `Hint ${i + 1}/3`}:</strong> ${escapeHtml(t(h, lang))}</div>`)
      .join('');

    skillPanelHtml = `
      <div class="card-sunk" style="display:grid;gap:12px;">
        <div class="chip-row" style="justify-content:space-between;">
          <div class="chip-row">
            <label class="sr-only" for="listen-accent">Accent</label>
            <select id="listen-accent" class="select select-inline" data-change="listen-accent">
              <option value="en-GB"${accent === 'en-GB' ? ' selected' : ''}>en-GB (UK)</option>
              <option value="en-US"${accent === 'en-US' ? ' selected' : ''}>en-US (US)</option>
            </select>
            <label class="sr-only" for="listen-rate">Speed</label>
            <select id="listen-rate" class="select select-inline mono" data-change="listen-rate">
              <option value="0.75"${rate === 0.75 ? ' selected' : ''}>0.75x</option>
              <option value="1"${rate === 1 ? ' selected' : ''}>1.0x</option>
              <option value="1.15"${rate === 1.15 ? ' selected' : ''}>1.15x</option>
            </select>
            <button type="button" class="btn btn-primary btn-tactile" data-action="tts-play">${uiState.ttsPlaying ? (lang === 'vi' ? 'Đang phát...' : 'Playing...') : (lang === 'vi' ? 'Phát Audio' : 'Play TTS')}</button>
            <button type="button" class="btn btn-sm" data-action="tts-stop">${lang === 'vi' ? 'Dừng' : 'Stop'}</button>
          </div>
          <div class="waveform${uiState.ttsPlaying ? ' playing' : ''}" aria-hidden="true">
            <span class="wave-bar"></span><span class="wave-bar"></span><span class="wave-bar"></span><span class="wave-bar"></span><span class="wave-bar"></span>
          </div>
        </div>
        <p style="font-weight:600;">${escapeHtml(t(listening.question, lang))}</p>
        <div class="option-list">
          ${opts.map((opt, idx) => {
            let cls = '';
            if (checked) {
              if (idx === listening.answerIndex) cls = ' correct juice-pop';
              else if (idx === selected) cls = ' wrong juice-shake';
            } else if (idx === selected) {
              cls = ' selected';
            }
            return `
              <button type="button" class="option-btn${cls}" data-action="listen-pick" data-index="${idx}">
                <span class="option-key">${String.fromCharCode(65 + idx)}</span>
                <span>${escapeHtml(opt)}</span>
              </button>
            `;
          }).join('')}
        </div>
        <div class="chip-row">
          <button type="button" class="btn btn-ok btn-tactile" data-action="listen-verify"${selected == null ? ' disabled' : ''}>${lang === 'vi' ? 'Kiểm tra đáp án' : 'Verify Answer'}</button>
          <button type="button" class="btn btn-sm" data-action="trigger-hint">${lang === 'vi' ? `Gợi ý (${hintLevel}/3)` : `Hint (${hintLevel}/3)`}</button>
          <button type="button" class="btn btn-sm btn-ghost" data-action="toggle-transcript"${checked ? '' : ' disabled'}>${checked ? (uiState.showTranscript ? (lang === 'vi' ? 'Ẩn Transcript' : 'Hide Transcript') : (lang === 'vi' ? 'Mở Transcript' : 'Reveal Transcript')) : (lang === 'vi' ? 'Transcript (khóa Active Recall)' : 'Transcript locked until attempt')}</button>
        </div>
        ${hints}
        ${checked && uiState.showTranscript ? `<div class="passage-box"><strong>Transcript:</strong> ${escapeHtml(listening.script || '')}</div>` : ''}
      </div>
    `;
  } else if (activeSkill === 'speaking') {
    const diff = uiState.speakingDiff;
    const estBand = diff ? (Math.round(((diff.accuracy / 100) * 5 + 3.5) * 2) / 2).toFixed(1) : '—';
    skillPanelHtml = `
      <div class="card-sunk" style="display:grid;gap:12px;">
        <div class="chip-row" style="justify-content:space-between;">
          <span class="badge badge-accent">${lang === 'vi' ? 'Thẻ gợi ý Speaking' : 'Speaking Cue Card'}</span>
          <span class="badge mono">${lang === 'vi' ? 'Ước lượng' : 'Est.'} Band ${estBand}</span>
        </div>
        <p style="font-weight:600;">${escapeHtml(t(speaking.prompt, lang))}</p>
        <div class="passage-box">
          <div class="eyebrow" style="margin-bottom:4px;">${lang === 'vi' ? 'Câu mẫu luyện Shadowing' : 'Shadowing Target Phrase'}</div>
          <strong>${escapeHtml(speaking.targetPhrase || '')}</strong>
        </div>
        ${Array.isArray(speaking.keywords) && speaking.keywords.length ? `<div class="chip-row"><span class="muted">${lang === 'vi' ? 'Từ khóa:' : 'Keywords:'}</span>${speaking.keywords.map((k) => `<span class="badge">${escapeHtml(k)}</span>`).join('')}</div>` : ''}
        <div class="chip-row">
          <button type="button" class="btn btn-sm" data-action="speaking-model">${lang === 'vi' ? 'Nghe mẫu' : 'Play Model'}</button>
          <button type="button" class="btn ${uiState.speakingListening ? 'btn-err' : 'btn-primary'} btn-tactile" data-action="speaking-record">${uiState.speakingListening ? (lang === 'vi' ? 'Đang thu âm...' : 'Listening...') : (lang === 'vi' ? 'Ghi âm / Mic' : 'Record / Mic')}</button>
        </div>
        <div>
          <label class="muted" for="speaking-transcript" style="display:block;margin-bottom:4px;">${lang === 'vi' ? 'Hoặc gõ lại câu bạn vừa nói (tự kiểm tra khi không có mic):' : 'Or type your spoken response (graceful fallback if mic is unavailable):'}</label>
          <textarea id="speaking-transcript" class="textarea" rows="3" data-input="speaking-draft" placeholder="${escapeHtml(speaking.targetPhrase || 'Type what you spoke...')}">${escapeHtml(uiState.speakingDraft || '')}</textarea>
        </div>
        <div class="chip-row">
          <button type="button" class="btn btn-ok btn-tactile" data-action="speaking-check">${lang === 'vi' ? 'So khớp từ (Diff)' : 'Check Shadowing'}</button>
          <button type="button" class="btn btn-sm btn-ghost" data-action="ask-tutor-speaking">${lang === 'vi' ? 'Nhờ Gia sư chấm' : 'Ask Tutor'}</button>
        </div>
        ${speaking.rubricHint ? `<p class="muted">${escapeHtml(t(speaking.rubricHint, lang))}</p>` : ''}
        ${diff ? `
          <div class="card-tight card" style="display:grid;gap:6px;">
            <div class="chip-row" style="justify-content:space-between;">
              <strong>${lang === 'vi' ? 'Kết quả so khớp từng từ' : 'Word-level diff'}</strong>
              <span class="badge ${diff.accuracy >= 75 ? 'badge-ok' : 'badge-warn'} mono">${diff.accuracy}% match</span>
            </div>
            <div class="diff-row">
              ${(diff.diff || diff.words || []).map((w) => {
                const status = w.status || (w.matched ? 'match' : 'missing');
                const cls = status === 'match' ? 'hit' : 'miss';
                const tag = status === 'extra' ? ' (+)' : '';
                return `<span class="diff-word ${cls}">${escapeHtml(w.word)}${tag}</span>`;
              }).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  } else if (activeSkill === 'reading') {
    const opts = Array.isArray(reading.options) ? reading.options : ['True', 'False', 'Not Given'];
    const selected = uiState.readChoice;
    const checked = uiState.readChecked;
    const passageHtml = checked
      ? highlightEvidence(reading.passage, reading.evidenceSentence)
      : escapeHtml(reading.passage || '');
    skillPanelHtml = `
      <div class="card-sunk" style="display:grid;gap:12px;">
        <div class="chip-row" style="justify-content:space-between;">
          <span class="badge badge-accent">${escapeHtml(reading.type || 'TFNG')}</span>
          ${checked ? `<span class="badge badge-ok">${lang === 'vi' ? 'Đã tô sáng dẫn chứng' : 'Evidence highlighted'}</span>` : ''}
        </div>
        <div class="passage-box">${passageHtml}</div>
        <p style="font-weight:600;">${escapeHtml(t(reading.question, lang))}</p>
        <div class="option-list">
          ${opts.map((opt, idx) => {
            let cls = '';
            if (checked) {
              if (idx === reading.answerIndex) cls = ' correct juice-pop';
              else if (idx === selected) cls = ' wrong juice-shake';
            } else if (idx === selected) {
              cls = ' selected';
            }
            return `
              <button type="button" class="option-btn${cls}" data-action="read-pick" data-index="${idx}">
                <span class="option-key">${String.fromCharCode(65 + idx)}</span>
                <span>${escapeHtml(opt)}</span>
              </button>
            `;
          }).join('')}
        </div>
        <div class="chip-row">
          <button type="button" class="btn btn-ok btn-tactile" data-action="read-verify"${selected == null ? ' disabled' : ''}>${lang === 'vi' ? 'Kiểm tra & hiện dẫn chứng' : 'Verify & Highlight Evidence'}</button>
        </div>
      </div>
    `;
  } else {
    const draft = uiState.writingDraft || '';
    const words = draft.trim() ? draft.trim().split(/\s+/).length : 0;
    const minW = Number(writing.minWords) || 60;
    const connectors = Array.isArray(writing.modelConnectors) ? writing.modelConnectors : [];
    const est = writingEstimate || { overall: 0, taskResponse: 0, coherence: 0, lexical: 0, grammar: 0, tips: [] };
    skillPanelHtml = `
      <div class="card-sunk" style="display:grid;gap:12px;">
        <div class="chip-row" style="justify-content:space-between;">
          <span class="badge badge-accent">${escapeHtml(writing.taskType || 'Task 2')}</span>
          <span data-word-count class="badge ${words >= minW ? 'badge-ok' : 'badge-warn'} mono">${words} / ${minW} ${lang === 'vi' ? 'từ' : 'words'}</span>
        </div>
        <p style="font-weight:600;">${escapeHtml(t(writing.prompt, lang))}</p>
        ${Array.isArray(writing.chartData) && writing.chartData.length ? `<div class="diagram-frame">${renderTask1ChartSvg(writing.chartData, t(lesson.title, lang), lang)}</div>` : ''}
        <div class="chip-row">
          <span class="muted">${lang === 'vi' ? 'Chèn từ nối:' : 'Insert connector:'}</span>
          ${connectors.map((c) => `<button type="button" class="pill-toggle" data-action="insert-connector" data-token="${escapeHtml(c)}">+ ${escapeHtml(c)}</button>`).join('')}
        </div>
        <label class="sr-only" for="writing-draft">${lang === 'vi' ? 'Bài viết IELTS' : 'IELTS Writing draft'}</label>
        <textarea id="writing-draft" class="textarea" rows="6" data-input="writing-draft" placeholder="${lang === 'vi' ? 'Viết câu trả lời của bạn tại đây...' : 'Draft your IELTS response here...'}">${escapeHtml(draft)}</textarea>
        <div class="chip-row">
          <button type="button" class="btn btn-primary btn-tactile" data-action="writing-save-para">${lang === 'vi' ? 'Lưu vào PARA Note' : 'Save to PARA Note'}</button>
          <button type="button" class="btn btn-sm" data-action="writing-add-srs">${lang === 'vi' ? 'Thêm lỗi vào SM-2' : 'Add Mistake to SM-2 Deck'}</button>
          <button type="button" class="btn btn-sm btn-ghost" data-action="ask-tutor-writing">${lang === 'vi' ? 'Chấm bằng Gia sư AI' : 'Grade with AI Tutor'}</button>
        </div>
        <div class="band-grid" aria-label="Offline IELTS band estimate">
          <div class="band-tile"><div class="band-tile-val">${Number(est.overall || 0).toFixed(1)}</div><div class="band-tile-lbl">Overall</div></div>
          <div class="band-tile"><div class="band-tile-val">${Number(est.taskResponse || 0).toFixed(1)}</div><div class="band-tile-lbl">Task</div></div>
          <div class="band-tile"><div class="band-tile-val">${Number(est.coherence || 0).toFixed(1)}</div><div class="band-tile-lbl">Coherence</div></div>
          <div class="band-tile"><div class="band-tile-val">${Number(est.lexical || 0).toFixed(1)}</div><div class="band-tile-lbl">Lexical</div></div>
        </div>
        ${Array.isArray(est.tips) && est.tips.length ? `<ul class="book-units">${est.tips.slice(0, 3).map((tip) => `<li>${escapeHtml(tip)}</li>`).join('')}</ul>` : ''}
      </div>
    `;
  }

  const changedTags = Array.isArray(step.changed)
    ? `<div class="chip-row">${step.changed.map((c) => `<span class="badge mono">${escapeHtml(c)}</span>`).join('')}</div>`
    : '';

  return `
    <section class="card card-tight" aria-label="Active lesson overview">
      <div class="lab-hud">
        ${renderMascot(mascotState, { size: 70, message: getMascotCopy(uiState, lang), streak: coreState.streak || 0, lang })}
        <div class="lab-hud-stats">
          <span class="stat-pill">${lang === 'vi' ? 'Bài' : 'Lesson'} <strong>${escapeHtml(lesson.num || String(lessonIdx + 1).padStart(2, '0'))}/${list.length}</strong></span>
          <span class="stat-pill">CEFR <strong>${escapeHtml(lesson.cefr || '')}</strong></span>
          <span class="stat-pill">IELTS <strong>${escapeHtml(lesson.ieltsTarget || '')}</strong></span>
          <span class="stat-pill">Combo <strong>${coreState.combo || 0}</strong></span>
          <button type="button" class="btn btn-sm" data-action="undo"${canUndo ? '' : ' disabled'} title="Ctrl+Z">${lang === 'vi' ? 'Hoàn tác' : 'Undo'} <span class="kbd">Ctrl+Z</span></button>
          <button type="button" class="btn btn-sm" data-action="trigger-hint" title="H">${lang === 'vi' ? 'Gợi ý' : 'Hint'} <span class="mono">${hintLevel}/3</span></button>
        </div>
      </div>
      <div class="chapter-strip" style="margin-top:12px;" aria-label="${lang === 'vi' ? 'Danh sách 12 bài học' : '12-lesson chapter strip'}">
        ${chapterStrip}
      </div>
      <div class="step-bar" role="group" aria-label="Lesson progression">
        ${stepBar}
      </div>
    </section>

    <div class="lab-grid">
      <section class="card" aria-label="Interactive skill stage">
        <div class="section-head">
          <div>
            <span class="eyebrow">${escapeHtml(t(lesson.level, lang))} · ${escapeHtml(t(lesson.efeRef, lang))}</span>
            <h1>${escapeHtml(t(lesson.title, lang))}</h1>
            <p class="subtext" style="margin-top:4px;">${escapeHtml(t(lesson.summary, lang))}</p>
          </div>
          <span class="badge badge-ok mono">${completedIds.size}/${list.length} ${lang === 'vi' ? 'xong' : 'done'}</span>
        </div>

        <div class="card-sunk" style="margin-bottom:14px;display:grid;gap:8px;">
          <div class="chip-row" style="justify-content:space-between;">
            <strong>${lang === 'vi' ? `Bước ${stepIdx + 1}` : `Step ${stepIdx + 1}`}: ${escapeHtml(t(step.title, lang))}</strong>
            <span class="badge mono">${stepIdx + 1}/${Math.max(1, steps.length)}</span>
          </div>
          ${step.procedure ? `<p style="font-weight:600;color:var(--accent);">${escapeHtml(t(step.procedure, lang))}</p>` : ''}
          ${step.description ? `<p class="subtext">${escapeHtml(t(step.description, lang))}</p>` : ''}
          ${step.warning ? `<div class="warning-box"><strong>${lang === 'vi' ? 'Lưu ý' : 'Watch out'}:</strong> ${escapeHtml(t(step.warning, lang))}</div>` : ''}
          ${changedTags}
        </div>

        <div class="skill-tabs" role="tablist" aria-label="IELTS four skills">
          ${skillTabs}
        </div>

        ${uiState.feedback ? `
          <div class="feedback-banner ${uiState.feedback.ok ? 'ok juice-pop' : 'err juice-shake'}" role="status" aria-live="polite" style="margin-bottom:12px;">
            <span>${escapeHtml(uiState.feedback.text)}${uiState.feedback.ok ? sparkBurstHtml(uiState.sparkFire) : ''}</span>
            <button type="button" class="btn btn-sm btn-ghost" data-action="clear-feedback" aria-label="Dismiss">×</button>
          </div>
        ` : ''}

        ${skillPanelHtml}

        <div class="chip-row" style="justify-content:space-between;margin-top:16px;padding-top:12px;border-top:1px solid var(--border);">
          <div class="chip-row">
            <button type="button" class="btn" data-action="prev-step">${lang === 'vi' ? '← Bước trước' : '← Previous'}</button>
            <button type="button" class="btn btn-primary btn-tactile" data-action="next-step">${lang === 'vi' ? 'Bước tiếp →' : 'Next Step →'}</button>
          </div>
          <button type="button" class="btn btn-ok btn-tactile" data-action="complete-lesson">${completedIds.has(lesson.id) ? (lang === 'vi' ? '✓ Đã hoàn thành' : '✓ Completed') : (lang === 'vi' ? 'Đánh dấu hoàn thành' : 'Mark Lesson Done')}</button>
        </div>
      </section>

      <aside style="display:grid;gap:16px;" aria-label="Progress telemetry and study context">
        <section class="card">
          <div class="section-head" style="margin-bottom:8px;">
            <span class="eyebrow">${lang === 'vi' ? 'Biểu đồ 4 kỹ năng IELTS' : '4-Skill IELTS Radar'}</span>
          </div>
          <div class="diagram-frame">${renderSkillRadarSvg(radar, lang)}</div>
        </section>

        <section class="card" style="display:grid;gap:10px;">
          <span class="eyebrow">${lang === 'vi' ? 'Ẩn dụ & bẫy tư duy' : 'Analogy & Study Trap'}</span>
          ${lesson.analogy ? `<p class="subtext"><strong>${lang === 'vi' ? 'Hình dung:' : 'Analogy:'}</strong> ${escapeHtml(t(lesson.analogy, lang))}</p>` : ''}
          ${lesson.lhtl?.trap ? `<div class="hint-box"><strong>${lang === 'vi' ? 'Bẫy ảo tưởng nắm vững:' : 'Illusion trap:'}</strong> ${escapeHtml(t(lesson.lhtl.trap, lang))}</div>` : ''}
          <button type="button" class="btn btn-sm" data-action="open-lhtl">${lang === 'vi' ? 'Mở Chunking & SM-2 →' : 'Open Chunking & SM-2 →'}</button>
        </section>
      </aside>
    </div>
  `;
}

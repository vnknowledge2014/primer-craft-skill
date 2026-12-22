// Learning How to Learn Cockpit: Focused/Diffuse Pomodoro, SM-2 Flip Deck,
// Chunking Word-Tile Builder, Interleaved Drill, and Illusion-of-Competence Meter.
import { escapeHtml, t, formatMMSS, sparkBurstHtml } from './dom.js';
import { renderNeuralModeSvg, renderForgettingCurveSvg } from './diagramsSvg.js';
import { renderMascot } from './mascotSvg.js';

export function renderLhtlCoach({
  pomo,
  srsCards,
  activeCardIndex,
  cardFlipped,
  chunkState,
  interleavedQuiz,
  interleavedIndex,
  interleavedChoice,
  interleavedChecked,
  competence,
  activeLesson,
  streak,
  sparkFire,
  lang,
}) {
  const mode = pomo?.mode || 'focused';
  const remaining = pomo?.remainingSec ?? (mode === 'focused' ? 1500 : 300);
  const cards = Array.isArray(srsCards) ? srsCards : [];
  const dueCards = cards.filter((c) => !c.dueAt || new Date(c.dueAt).getTime() <= Date.now());
  const deck = dueCards.length ? dueCards : cards;
  const idx = deck.length ? activeCardIndex % deck.length : 0;
  const card = deck[idx];

  const pool = Array.isArray(chunkState?.pool) ? chunkState.pool : [];
  const picked = Array.isArray(chunkState?.picked) ? chunkState.picked : [];

  const quiz = Array.isArray(interleavedQuiz) ? interleavedQuiz : [];
  const qItem = quiz[interleavedIndex % Math.max(1, quiz.length)];

  const ratioPct = Math.max(0, Math.min(100, Math.round((competence?.ratio ?? competence?.score ?? 0.5) * 100)));
  const compLevel = ratioPct >= 65 ? '' : ratioPct >= 40 ? 'warn' : 'err';

  return `
    <section class="card card-tight">
      <div class="lab-hud">
        ${renderMascot(mode === 'diffuse' ? 'diffuse-nap' : 'idle', {
          size: 68,
          streak,
          lang,
          message: mode === 'diffuse'
            ? (lang === 'vi' ? 'Chế độ khuếch tán: thả lỏng để não kết nối ý tưởng.' : 'Diffuse break: let your brain link distant chunks.')
            : (lang === 'vi' ? 'Chế độ tập trung: nhớ chủ động trước khi lật đáp án.' : 'Focused sprint: recall first before flipping answers.'),
        })}
        <div class="lab-hud-stats">
          <span class="stat-pill">${lang === 'vi' ? 'Thẻ đến hạn' : 'Due SM-2'} <strong>${dueCards.length}</strong></span>
          <span class="stat-pill">${lang === 'vi' ? 'Tổng thẻ' : 'Total Cards'} <strong>${cards.length}</strong></span>
          <span class="stat-pill">${lang === 'vi' ? 'Hiệu suất ôn' : 'Active Ratio'} <strong>${ratioPct}%</strong></span>
        </div>
      </div>
    </section>

    <div class="lhtl-grid">
      <section class="card" style="display:grid;gap:12px;">
        <div class="section-head" style="margin-bottom:0;">
          <div>
            <span class="eyebrow">Pomodoro · Learning How to Learn</span>
            <h2>${mode === 'diffuse' ? (lang === 'vi' ? 'Diffuse Mode (Nghỉ khuếch tán)' : 'Diffuse Mode') : (lang === 'vi' ? 'Focused Mode (Tập trung sâu)' : 'Focused Mode')}</h2>
          </div>
          <div class="timer-readout" style="color:${mode === 'diffuse' ? 'var(--ok)' : 'var(--accent)'};">${formatMMSS(remaining)}</div>
        </div>
        <div class="diagram-frame">${renderNeuralModeSvg(mode, lang)}</div>
        <div class="chip-row">
          <button type="button" class="btn btn-primary btn-tactile" data-action="pomo-toggle">${pomo?.running ? (lang === 'vi' ? 'Tạm dừng' : 'Pause') : (lang === 'vi' ? 'Bắt đầu' : 'Start')}</button>
          <button type="button" class="btn" data-action="pomo-switch">${lang === 'vi' ? 'Đổi Focused/Diffuse' : 'Switch Mode'}</button>
          <button type="button" class="btn" data-action="pomo-reset">${lang === 'vi' ? 'Đặt lại' : 'Reset'}</button>
          <button type="button" class="btn btn-sm btn-warn" data-action="pomo-demo">${lang === 'vi' ? 'Demo 10s' : '10s Demo'}</button>
        </div>
      </section>

      <section class="card" style="display:grid;gap:12px;">
        <div class="section-head" style="margin-bottom:0;">
          <div>
            <span class="eyebrow">${lang === 'vi' ? 'Lặp lại ngắt quãng SM-2' : 'Active Recall SM-2 Deck'}</span>
            <h2>${lang === 'vi' ? 'Đường cong quên & Thẻ ghi nhớ' : 'Forgetting Curve & Flip Deck'}</h2>
          </div>
          <span class="badge mono">${deck.length ? `${idx + 1}/${deck.length}` : '0/0'}</span>
        </div>
        <div class="diagram-frame">${renderForgettingCurveSvg(cards, lang)}</div>
        ${card ? `
          <div class="flashcard-stage${cardFlipped ? ' juice-pop' : ''}">
            <span class="badge badge-accent mono">${escapeHtml(card.tag || 'vocab')} · EF ${Number(card.easeFactor || 2.5).toFixed(2)}</span>
            <div style="font-family:var(--font-display);font-size:20px;font-weight:700;">${escapeHtml(card.front || '')}</div>
            ${cardFlipped
              ? `<div style="border-top:1px solid var(--border);padding-top:10px;width:100%;font-size:15px;">${escapeHtml(t(card.back, lang))}</div>`
              : `<button type="button" class="btn btn-primary btn-tactile" data-action="srs-flip">${lang === 'vi' ? 'Lật xem đáp án' : 'Reveal Answer'}</button>`}
          </div>
          ${cardFlipped ? `
            <div class="chip-row" style="justify-content:center;">
              <button type="button" class="btn btn-err btn-sm btn-tactile" data-action="srs-grade" data-grade="1">Again (1)</button>
              <button type="button" class="btn btn-warn btn-sm btn-tactile" data-action="srs-grade" data-grade="2">Hard (2)</button>
              <button type="button" class="btn btn-ok btn-sm btn-tactile" data-action="srs-grade" data-grade="3">Good (3)${sparkBurstHtml(sparkFire)}</button>
              <button type="button" class="btn btn-primary btn-sm btn-tactile" data-action="srs-grade" data-grade="4">Easy (4)</button>
            </div>` : ''}
        ` : `<p class="muted">${lang === 'vi' ? 'Chưa có thẻ SM-2.' : 'No SM-2 flashcards loaded yet.'}</p>`}
      </section>

      <section class="card" style="display:grid;gap:12px;">
        <div class="section-head" style="margin-bottom:0;">
          <div>
            <span class="eyebrow">${lang === 'vi' ? 'Đóng gói kiến thức (Chunking)' : 'Chunking Word-Tile Builder'}</span>
            <h3>${lang === 'vi' ? 'Ghép đúng cụm câu từ bài hiện tại' : 'Assemble the target chunk in order'}</h3>
          </div>
          <span class="badge mono">${escapeHtml(activeLesson?.num || '01')}</span>
        </div>
        <div class="muted">${lang === 'vi' ? 'Khung câu đã ghép:' : 'Your sequence:'}</div>
        <div class="chunk-tray">
          ${picked.length
            ? picked.map((tok, i) => `<button type="button" class="chunk-tile placed juice-pop" data-action="chunk-remove" data-pos="${i}">${escapeHtml(tok)}</button>`).join('')
            : `<span class="muted">${lang === 'vi' ? 'Bấm các mảnh bên dưới theo thứ tự đúng...' : 'Click tiles below in order...'}</span>`}
        </div>
        <div class="chunk-tray" style="border-style:solid;background:var(--surface);">
          ${pool.map((tok, i) => `<button type="button" class="chunk-tile" data-action="chunk-pick" data-pos="${i}">${escapeHtml(tok)}</button>`).join('')}
        </div>
        <div class="chip-row">
          <button type="button" class="btn btn-ok btn-sm btn-tactile" data-action="chunk-check"${picked.length ? '' : ' disabled'}>${lang === 'vi' ? 'Kiểm tra Chunk' : 'Check Order'}</button>
          <button type="button" class="btn btn-sm" data-action="chunk-reset">${lang === 'vi' ? 'Xáo lại' : 'Reset Tiles'}</button>
        </div>
        ${chunkState?.result ? `<div class="feedback-banner ${chunkState.result.ok ? 'ok juice-pop' : 'err juice-shake'}">${escapeHtml(chunkState.result.message)}</div>` : ''}
      </section>

      <section class="card" style="display:grid;gap:12px;">
        <div class="section-head" style="margin-bottom:0;">
          <div>
            <span class="eyebrow">${lang === 'vi' ? 'Luyện xen kẽ (Interleaving)' : 'Interleaving Mixed Drill'}</span>
            <h3>${lang === 'vi' ? 'Trộn ngẫu nhiên nhiều bài & cấp độ' : 'Cross-tier concept drill'}</h3>
          </div>
          <button type="button" class="btn btn-sm" data-action="interleave-shuffle">${lang === 'vi' ? 'Trộn mới' : 'Shuffle'}</button>
        </div>
        ${qItem ? `
          <div class="chip-row">
            <span class="badge badge-accent mono">${escapeHtml(qItem.skill || 'mixed')} · ${escapeHtml(qItem.cefr || '')}</span>
            <span class="muted">${escapeHtml(qItem.lessonTitle || '')}</span>
          </div>
          <p style="font-weight:600;">${escapeHtml(t(qItem.prompt || qItem.question, lang))}</p>
          ${Array.isArray(qItem.options) && qItem.options.length ? `
          <div class="option-list">
            ${qItem.options.map((opt, i) => {
              let cls = '';
              if (interleavedChecked) {
                if (i === qItem.answerIndex) cls = ' correct juice-pop';
                else if (i === interleavedChoice) cls = ' wrong juice-shake';
              } else if (i === interleavedChoice) {
                cls = ' selected';
              }
              return `<button type="button" class="option-btn${cls}" data-action="interleave-pick" data-index="${i}"><span class="option-key">${String.fromCharCode(65 + i)}</span><span>${escapeHtml(opt)}</span></button>`;
            }).join('')}
          </div>
          <div class="chip-row">
            <button type="button" class="btn btn-ok btn-sm btn-tactile" data-action="interleave-verify"${interleavedChoice == null ? ' disabled' : ''}>${lang === 'vi' ? 'Kiểm tra' : 'Check'}</button>
            <button type="button" class="btn btn-sm" data-action="interleave-next">${lang === 'vi' ? 'Câu khác →' : 'Next Item →'}</button>
          </div>
          ` : `
          <div class="passage-box">
            ${qItem.targetPhrase ? `<strong>${escapeHtml(qItem.targetPhrase)}</strong>` : ''}
            ${Array.isArray(qItem.shuffledTokens) ? `<div class="chip-row">${qItem.shuffledTokens.map((tok) => `<span class="badge">${escapeHtml(tok)}</span>`).join('')}</div>` : ''}
          </div>
          ${interleavedChecked && Array.isArray(qItem.targetTokens) ? `<div class="hint-box"><strong>${lang === 'vi' ? 'Thứ tự chuẩn:' : 'Target order:'}</strong> ${escapeHtml(qItem.targetTokens.join(' · '))}</div>` : ''}
          <div class="chip-row">
            <button type="button" class="btn btn-ok btn-sm btn-tactile" data-action="interleave-verify-self">${lang === 'vi' ? 'Đã tự nhớ & nói' : 'Recalled / Reveal'}</button>
            <button type="button" class="btn btn-sm" data-action="interleave-next">${lang === 'vi' ? 'Câu khác →' : 'Next Item →'}</button>
          </div>
          `}
        ` : `<p class="muted">${lang === 'vi' ? 'Chưa có câu hỏi trộn.' : 'No interleaved items available.'}</p>`}
      </section>
    </div>

    <section class="card" style="display:grid;gap:10px;">
      <div class="section-head" style="margin-bottom:0;">
        <div>
          <span class="eyebrow">${lang === 'vi' ? 'Phát hiện ảo tưởng nắm vững' : 'Illusion-of-Competence Meter'}</span>
          <h3>${escapeHtml(competence?.status ? competence.status.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : (ratioPct >= 60 ? 'Healthy Active Recall' : 'Watch for passive re-reading'))}</h3>
        </div>
        <span class="badge mono">${lang === 'vi' ? 'Thụ động' : 'Passive'} ${competence?.passiveViews ?? 0} · ${lang === 'vi' ? 'Chủ động' : 'Active'} ${competence?.activeRecalls ?? 0}</span>
      </div>
      <div class="meter-bar" role="progressbar" aria-valuenow="${ratioPct}" aria-valuemin="0" aria-valuemax="100">
        <div class="meter-fill ${compLevel}" style="width:${ratioPct}%;"></div>
      </div>
      <p class="subtext">${escapeHtml(competence?.message || competence?.advice || (lang === 'vi' ? 'Cân bằng bằng cách trả lời câu hỏi, nói nhại và ôn thẻ SM-2 thay vì chỉ đọc lại đáp án.' : 'Offset passive reading by checking answers, shadowing aloud, and grading SM-2 cards from memory.'))}</p>
    </section>
  `;
}

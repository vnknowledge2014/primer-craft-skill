#!/usr/bin/env node
// Single-Source Complete 19-Chapter Bilingual Book Compiler (ADR-002)
// Emits book-dist/TypeRail-Book-{EN,VI}.{md,html} with 38 static-first Before/After SVGs per language (76 total).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { BOOK_ACTS } from '../src/content/bookOutline.js';
import {
  computeStormState, computePipeState, computeRecursionState,
  computeAdtState, computeRailroadState, computeOnionState, computeEvolveState,
} from '../src/model/fpDddModel.js';
import {
  computeSmartCtorState, computeStateMachineState, computeAlgebraState,
  computeWorkflowDiState, computeFunctorState, computeTransformerState,
} from '../src/model/act2to3Models.js';
import { computeContextMapState, computeCqrsState, computeFullStackState } from '../src/model/act4Models.js';

import { renderEventStormSvg, renderRecursionSvg, renderBoss1Svg } from '../src/views/diagramsAct1.js';
import { renderSmartCtorSvg, renderStateMachineSvg, renderMonoidFoldSvg } from '../src/views/diagramsAct2.js';
import { renderWorkflowDiSvg, renderFunctorSvg, renderTransformerSvg, renderBoss3Svg } from '../src/views/diagramsAct3.js';
import { renderContextMapSvg, renderCqrsSvg, renderFullStackSvg } from '../src/views/diagramsAct4.js';
import {
  renderPipeSvg, renderAdtSvg, renderRailroadSvg, renderOnionSvg, renderEvolveSvg, renderBenchSvg,
} from '../src/views/diagrams2d.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'));

const act1 = readJson('src/content/act1.json');
const act2 = readJson('src/content/act2.json');
const act3 = readJson('src/content/act3.json');
const act4 = readJson('src/content/act4.json');
const act2to4 = readJson('src/content/act2to4Book.json');
const lessonsData = readJson('src/content/lessons.json');
const glossary = readJson('src/content/glossary.json');

const allChapters = [
  { id: 'ch01', act: 'I', meta: act1.chapters.ch01, ba: (l) => { const b = { approach: 'dbFirst', contextLens: 'orderTaking' }; const a = { approach: 'ddd', contextLens: 'orderTaking' }; return { bLabel: l === 'vi' ? 'Trước: Bảng SQL trộn 3 ngữ cảnh' : 'Before: Coupled SQL table', aLabel: l === 'vi' ? 'Sau: Event Storming + Ngữ cảnh riêng' : 'After: Event Storming + Contexts', bSvg: renderEventStormSvg(b, l), aSvg: renderEventStormSvg(a, l), bCode: computeStormState(b).code, aCode: computeStormState(a).code }; } },
  { id: 'ch02', act: 'I', meta: act1.chapters.ch02, ba: (l) => { const b = { input: '0', style: 'impure', taxRate: 0.1, curried: false, callCount: 2 }; const a = { input: '120', style: 'pure', taxRate: 0.1, curried: true, callCount: 2 }; return { bLabel: l === 'vi' ? 'Trước: Hàm Impure crash khi 0' : 'Before: Impure crash on 0', aLabel: l === 'vi' ? 'Sau: Hàm thuần Maybe + Memo hit' : 'After: Pure Maybe + Memo hit', bSvg: renderPipeSvg(b, l), aSvg: renderPipeSvg(a, l), bCode: computePipeState(b).code, aCode: computePipeState(a).code }; } },
  { id: 'ch03', act: 'I', meta: act1.chapters.ch03, ba: (l) => { const b = { style: 'forLoop', step: 2, pipeOrder: true }; const a = { style: 'tailRec', step: 3, pipeOrder: true }; return { bLabel: l === 'vi' ? 'Trước: Vòng lặp biến đổi' : 'Before: Mutable loop', aLabel: l === 'vi' ? 'Sau: Đệ quy đuôi O(1)' : 'After: Tail recursion O(1)', bSvg: renderRecursionSvg(b, l), aSvg: renderRecursionSvg(a, l), bCode: computeRecursionState(b).code, aCode: computeRecursionState(a).code }; } },
  { id: 'ch04', act: 'I', meta: act1.chapters.ch04, ba: (l) => { const b = { caseIndex: 3, levers: { designMode: 'dbFirst', purity: 'impure', totality: 'partial', curried: true, iteration: 'forLoop' }, moves: 0, hintLevel: 0 }; const a = { caseIndex: 3, levers: { designMode: 'eventStorm', purity: 'pure', totality: 'total', curried: true, iteration: 'tailRec' }, moves: 4, hintLevel: 0 }; return { bLabel: l === 'vi' ? 'Trước: Boss I lỗi' : 'Before: Act I failing', aLabel: l === 'vi' ? 'Sau: Boss I 100%' : 'After: Act I 100% pass', bSvg: renderBoss1Svg(b, l), aSvg: renderBoss1Svg(a, l), bCode: '-- dbFirst, impure, partial, forLoop', aCode: '-- eventStorm, pure, total, tailRec' }; } },
  { id: 'ch05', act: 'II', meta: { ...lessonsData.lessons[1], ...act2to4.ch05, id: 'ch05', num: '05' }, ba: (l) => { const b = { wrapNewtype: false, splitSumType: false, guardNonEmpty: false }; const a = { wrapNewtype: true, splitSumType: true, guardNonEmpty: true }; return { bLabel: l === 'vi' ? 'Trước: 6 trạng thái phi pháp' : 'Before: 6 illegal states', aLabel: l === 'vi' ? 'Sau: 0 trạng thái phi pháp' : 'After: 0 illegal states', bSvg: renderAdtSvg(b, l), aSvg: renderAdtSvg(a, l), bCode: computeAdtState(b).code, aCode: computeAdtState(a).code }; } },
  { id: 'ch06', act: 'II', meta: act2.chapters.ch06, ba: (l) => { const b = { sample: 'G12', eqMode: 'value', addressChanged: true, aggregateRoot: false }; const a = { sample: 'W1234', eqMode: 'entity', addressChanged: true, aggregateRoot: true }; return { bLabel: l === 'vi' ? 'Trước: Mã G12 sai, bỏ qua gốc' : 'Before: Bad code, root bypassed', aLabel: l === 'vi' ? 'Sau: Smart Ctor + Entity ID' : 'After: Smart Ctor + Entity ID', bSvg: renderSmartCtorSvg(b, l), aSvg: renderSmartCtorSvg(a, l), bCode: computeSmartCtorState(b).code, aCode: computeSmartCtorState(a).code }; } },
  { id: 'ch07', act: 'II', meta: act2.chapters.ch07, ba: (l) => { const b = { cartState: 'empty', itemsCount: 0, typedMode: false, lastBlocked: false }; const a = { cartState: 'empty', itemsCount: 0, typedMode: true, lastBlocked: true }; return { bLabel: l === 'vi' ? 'Trước: Cờ boolean hở bước chuyển' : 'Before: Boolean flags allow bad pay', aLabel: l === 'vi' ? 'Sau: Compiler chặn bước sai' : 'After: Typed FSM blocks bad pay', bSvg: renderStateMachineSvg(b, l), aSvg: renderStateMachineSvg(a, l), bCode: computeStateMachineState(b).code, aCode: computeStateMachineState(a).code }; } },
  { id: 'ch08', act: 'II', meta: act2.chapters.ch08, ba: (l) => { const b = { view: 'monoid', domain: 'sum', foldDir: 'foldl', showLaws: true }; const a = { view: 'fold', domain: 'sum', foldDir: 'foldr', showLaws: true }; return { bLabel: l === 'vi' ? 'Monoid: Luật kết hợp' : 'Monoid: Associativity law', aLabel: l === 'vi' ? 'Foldable: Gập phải về 60' : 'Foldable: Right fold to 60', bSvg: renderMonoidFoldSvg(b, l), aSvg: renderMonoidFoldSvg(a, l), bCode: computeAlgebraState(b).code, aCode: computeAlgebraState(a).code }; } },
  { id: 'ch09', act: 'III', meta: act3.chapters.ch09, ba: (l) => { const b = { style: 'container', bakedCode: false, bakedAddr: false, bakedPrice: false }; const a = { style: 'partialApp', bakedCode: true, bakedAddr: true, bakedPrice: true }; return { bLabel: l === 'vi' ? 'Trước: OOP Container (3 mocks)' : 'Before: OOP Container (3 mocks)', aLabel: l === 'vi' ? 'Sau: Partial App DI (0 mocks)' : 'After: Partial App DI (0 mocks)', bSvg: renderWorkflowDiSvg(b, l), aSvg: renderWorkflowDiSvg(a, l), bCode: computeWorkflowDiState(b).code, aCode: computeWorkflowDiState(a).code }; } },
  { id: 'ch10', act: 'III', meta: act3.chapters.ch10, ba: (l) => { const b = { box: 'either', valueOk: true, op: 'map' }; const a = { box: 'either', valueOk: false, op: 'lmap' }; return { bLabel: 'Functor: map (+10) on Right', aLabel: 'Bifunctor: lmap on Left', bSvg: renderFunctorSvg(b, l), aSvg: renderFunctorSvg(a, l), bCode: computeFunctorState(b).code, aCode: computeFunctorState(a).code }; } },
  { id: 'ch11', act: 'III', meta: { ...lessonsData.lessons[2], ...act2to4.ch11, id: 'ch11', num: '11' }, ba: (l) => { const b = { mode: 'either', faultCode: true, faultAddress: true, faultPrice: false, showAdapters: true }; const a = { mode: 'validation', faultCode: true, faultAddress: true, faultPrice: false, showAdapters: true }; return { bLabel: l === 'vi' ? 'Trước: Either báo 1/2 lỗi' : 'Before: Either reports 1/2', aLabel: l === 'vi' ? 'Sau: Applicative V gom 2/2' : 'After: Applicative V 2/2', bSvg: renderRailroadSvg(b, l), aSvg: renderRailroadSvg(a, l), bCode: computeRailroadState(b).code, aCode: computeRailroadState(a).code }; } },
  { id: 'ch12', act: 'III', meta: act3.chapters.ch12, ba: (l) => { const b = { style: 'pyramid', needConfig: true, needError: true, needDb: true }; const a = { style: 'transformer', needConfig: true, needError: true, needDb: true }; return { bLabel: l === 'vi' ? 'Trước: Kim tự tháp lồng 3 cấp' : 'Before: 3-level pyramid', aLabel: l === 'vi' ? 'Sau: Chồng AppM phẳng' : 'After: Flat AppM stack', bSvg: renderTransformerSvg(b, l), aSvg: renderTransformerSvg(a, l), bCode: computeTransformerState(b).code, aCode: computeTransformerState(a).code }; } },
  { id: 'ch13', act: 'III', meta: act3.chapters.ch13, ba: (l) => { const b = { caseIndex: 3, levers: { diMode: 'container', lmapUnified: false, valMode: 'raw', traverseLines: false, stackMode: 'pyramid' }, moves: 0, hintLevel: 0 }; const a = { caseIndex: 3, levers: { diMode: 'partial', lmapUnified: true, valMode: 'applicative', traverseLines: true, stackMode: 'transformer' }, moves: 4, hintLevel: 0 }; return { bLabel: l === 'vi' ? 'Trước: Boss III chưa sửa' : 'Before: Act III failing', aLabel: l === 'vi' ? 'Sau: Boss III 100%' : 'After: Act III 100% pass', bSvg: renderBoss3Svg(b, l), aSvg: renderBoss3Svg(a, l), bCode: '-- container, raw, no lmap, pyramid', aCode: '-- partial, lmap, V+traverse, AppM' }; } },
  { id: 'ch14', act: 'IV', meta: act4.chapters.ch14, ba: (l) => { const b = { relation: 'shared', legacyRenamed: true }; const a = { relation: 'acl', legacyRenamed: true }; return { bLabel: l === 'vi' ? 'Trước: Shared Kernel gãy 9 file' : 'Before: Shared Kernel breaks 9 files', aLabel: l === 'vi' ? 'Sau: ACL chắn gọn 0 file lõi gãy' : 'After: ACL shields core (0 broken)', bSvg: renderContextMapSvg(b, l), aSvg: renderContextMapSvg(a, l), bCode: computeContextMapState(b).code, aCode: computeContextMapState(a).code }; } },
  { id: 'ch15', act: 'IV', meta: { ...lessonsData.lessons[3], ...act2to4.ch15, id: 'ch15', num: '15' }, ba: (l) => { const b = { viewMode: 'sandwich', payload: 'valid', pureSandwich: false }; const a = { viewMode: 'sandwich', payload: 'valid', pureSandwich: true }; return { bLabel: l === 'vi' ? 'Trước: Trộn DB/Email (4 mocks)' : 'Before: Tangled IO (4 mocks)', aLabel: l === 'vi' ? 'Sau: Bánh kẹp thuần (0 mocks)' : 'After: Pure Sandwich (0 mocks)', bSvg: renderOnionSvg(b, l), aSvg: renderOnionSvg(a, l), bCode: computeOnionState(b).code, aCode: computeOnionState(a).code }; } },
  { id: 'ch16', act: 'IV', meta: act4.chapters.ch16, ba: (l) => { const b = { runtime: 'effect', model: 'crud', orderCount: 4 }; const a = { runtime: 'aff', model: 'cqrs', orderCount: 4 }; return { bLabel: l === 'vi' ? 'Trước: Effect + CRUD khóa bảng' : 'Before: Sync Effect + CRUD lock', aLabel: l === 'vi' ? 'Sau: Aff song song + CQRS (0 ms)' : 'After: Parallel Aff + CQRS (0 ms)', bSvg: renderCqrsSvg(b, l), aSvg: renderCqrsSvg(a, l), bCode: computeCqrsState(b).code, aCode: computeCqrsState(a).code }; } },
  { id: 'ch17', act: 'IV', meta: act4.chapters.ch17, ba: (l) => { const b = { guardedFfi: false, renamedField: false }; const a = { guardedFfi: true, renamedField: true }; return { bLabel: l === 'vi' ? 'Trước: FFI rủi ro cao' : 'Before: Unsafe FFI crash risk', aLabel: l === 'vi' ? 'Sau: Guarded FFI + 0 lệch API' : 'After: Safe FFI + 0 silent drift', bSvg: renderFullStackSvg(b, l), aSvg: renderFullStackSvg(a, l), bCode: computeFullStackState(b).code, aCode: computeFullStackState(a).code }; } },
  { id: 'ch18', act: 'IV', meta: { ...lessonsData.lessons[4], ...act2to4.ch18, id: 'ch18', num: '18' }, ba: (l) => { const b = { shipping: false, vipFree: false, promoCode: false, businessHours: false }; const a = { shipping: true, vipFree: true, promoCode: true, businessHours: true }; return { bLabel: l === 'vi' ? 'Trước: Luồng cơ bản' : 'Before: Baseline workflow', aLabel: l === 'vi' ? 'Sau: 4 yêu cầu, 0 lỗi ngầm' : 'After: 4 changes, 0 silent bugs', bSvg: renderEvolveSvg(b, l), aSvg: renderEvolveSvg(a, l), bCode: computeEvolveState(b).code, aCode: computeEvolveState(a).code }; } },
  { id: 'ch19', act: 'IV', meta: { ...lessonsData.lessons[5], ...act2to4.ch19, id: 'ch19', num: '19' }, ba: (l) => { const b = { caseIndex: 3, levers: { totalOutput: 'total', sumTypes: true, nonEmptyGuard: true, smartCtor: true, railMode: 'validation', errorUnifier: true, dtoGate: false, ioSandwich: false, vipType: false }, moves: 0, hintLevel: 0 }; const a = { caseIndex: 3, levers: { totalOutput: 'total', sumTypes: true, nonEmptyGuard: true, smartCtor: true, railMode: 'validation', errorUnifier: true, dtoGate: true, ioSandwich: true, vipType: true }, moves: 3, hintLevel: 0 }; return { bLabel: l === 'vi' ? 'Trước: Ca 4 chưa khóa ranh giới' : 'Before: Case 4 open', aLabel: l === 'vi' ? 'Sau: Capstone 100% kín' : 'After: Capstone 100% sealed', bSvg: renderBenchSvg(b, l), aSvg: renderBenchSvg(a, l), bCode: '-- dtoGate: false, ioSandwich: false, vipType: false', aCode: '-- dtoGate: true, ioSandwich: true, vipType: true' }; } },
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function buildMarkdown(lang) {
  const vi = lang === 'vi';
  const lines = [
    vi ? '# The TypeRail Book — PureScript, FP & Functional DDD (Trọn bộ 19 Chương — VI)' : '# The TypeRail Book — PureScript, FP & Functional DDD (Complete 19-Chapter EN Edition)',
    '',
    vi
      ? '> Tổng hợp hoàn chỉnh từ *Functional Programming Made Easier* (Charles Scalfani, C1–30) và *Domain Modeling Made Functional* (Scott Wlaschin, C1–13). Xuất tự động bởi `primer-craft` v2.0 Single-Source Compiler.'
      : '> Complete synthesis of *Functional Programming Made Easier* (Charles Scalfani, Ch 1–30) and *Domain Modeling Made Functional* (Scott Wlaschin, Ch 1–13). Compiled via `primer-craft` v2.0.',
    '',
    vi ? '## Mục lục 4 Phần (19/19 Chương LIVE)' : '## 4-Act Table of Contents (19/19 Chapters LIVE)',
  ];
  for (const act of BOOK_ACTS) {
    lines.push(`\n### ${act.title[lang]} — ${act.sub[lang]}`);
    for (const ch of act.chapters) lines.push(`- **Ch ${ch.num}:** ${ch.title[lang]} (${ch.ref}) — ${ch.summary[lang]}`);
  }
  lines.push(`\n## ${vi ? 'Bảng thuật ngữ thống nhất (25 khái niệm)' : 'Ubiquitous Glossary (25 Concepts)'}`);
  for (const g of glossary.concepts) lines.push(`- **${g.term[lang]}:** ${g.definition[lang]} *(${vi ? 'Ẩn dụ' : 'Metaphor'}: ${g.metaphor[lang]})*`);
  for (const ch of allChapters) {
    const m = ch.meta;
    const ba = ch.ba(lang);
    lines.push(`\n---\n\n## ${vi ? 'Chương' : 'Chapter'} ${m.num}: ${m.title[lang]}`);
    lines.push(`*${m.level[lang]} · Act ${ch.act} · ${m.bookRef[lang]} · Deep-link: \`#${ch.id}\`*`);
    lines.push(`\n> **${vi ? 'Ẩn dụ vật lý' : 'Physical Metaphor'}:** ${m.metaphor[lang]}`);
    for (const p of m.prose || []) lines.push(`\n### ${p.heading[lang]}\n${p.body[lang]}`);
    lines.push(`\n### ${ba.bLabel}\n\`\`\`purescript\n${ba.bCode}\n\`\`\``);
    lines.push(`\n### ${ba.aLabel}\n\`\`\`purescript\n${ba.aCode}\n\`\`\``);
    if (m.miniCheck) {
      lines.push(`\n### ${vi ? 'Kiểm tra nhanh 30 giây' : '30-Second Mini-Check'}\n${m.miniCheck.question[lang]}`);
      m.miniCheck.options.forEach((opt, i) => lines.push(`- ${i === m.miniCheck.answerIdx ? '**[✓]**' : '[ ]'} ${opt[lang]}`));
      lines.push(`> *${m.miniCheck.explain[lang]}*`);
    }
  }
  return lines.join('\n') + '\n';
}

function buildHtml(lang) {
  const vi = lang === 'vi';
  const title = vi ? 'The TypeRail Book — Trọn bộ 19 Chương (Tiếng Việt)' : 'The TypeRail Book — Complete 19-Chapter Edition (English)';
  let svgCount = 0;
  const chaptersHtml = allChapters.map((ch) => {
    const m = ch.meta;
    const ba = ch.ba(lang);
    svgCount += 2;
    return `<section class="chapter" id="${ch.id}">
      <div class="kicker">${vi ? 'Chương' : 'Chapter'} ${m.num} · Act ${ch.act} · ${esc(m.level[lang])}</div>
      <h2>${esc(m.title[lang])}</h2>
      <p class="lead">${esc(m.summary[lang])}</p>
      <p class="ref">${esc(m.bookRef[lang])} · <code>#${ch.id}</code></p>
      <blockquote class="metaphor"><strong>${vi ? 'Ẩn dụ vật lý:' : 'Physical Metaphor:'}</strong> ${esc(m.metaphor[lang])}</blockquote>
      ${(m.prose || []).map((p) => `<h3>${esc(p.heading[lang])}</h3><p>${esc(p.body[lang])}</p>`).join('')}
      <figure class="fig"><figcaption>${esc(ba.bLabel)}</figcaption>${ba.bSvg}<pre><code>${esc(ba.bCode)}</code></pre></figure>
      <figure class="fig"><figcaption>${esc(ba.aLabel)}</figcaption>${ba.aSvg}<pre><code>${esc(ba.aCode)}</code></pre></figure>
      ${m.miniCheck ? `<div class="quiz"><strong>${vi ? 'Kiểm tra nhanh:' : 'Mini-Check:'}</strong> ${esc(m.miniCheck.question[lang])}<ul>${m.miniCheck.options.map((o, i) => `<li>${i === m.miniCheck.answerIdx ? '<strong>✓</strong> ' : '○ '}${esc(o[lang])}</li>`).join('')}</ul><p class="explain">${esc(m.miniCheck.explain[lang])}</p></div>` : ''}
    </section>`;
  }).join('\n');

  const html = `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <style>
    :root {
      --paper: #f8f7f3; --canvas: #f8f7f3; --surface: #ffffff; --sunk: #eceae2;
      --line: #d4d0c5; --line-strong: #9ca3b2; --ink: #161b26; --ink-2: #3d4659;
      --ink-muted: #525d73; --muted: #525d73; --accent: #0f4c81; --accent-bg: #e7f0f8;
      --ok: #136844; --ok-bg: #e6f4ed; --warn: #9a4700; --warn-bg: #fef1e3;
      --err: #b3261e; --err-bg: #fceaea;
      --font-display: 'Space Grotesk', system-ui, sans-serif;
      --font-body: 'Inter', system-ui, sans-serif;
      --font-mono: 'JetBrains Mono', ui-monospace, monospace;
    }
    body { margin: 0; background: var(--canvas); color: var(--ink); font-family: var(--font-body); font-size: 15px; line-height: 1.6; }
    main { max-width: 820px; margin: 0 auto; padding: 32px 20px; }
    .cover, .glossary, .chapter { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 24px; margin-bottom: 24px; break-inside: avoid-page; }
    h1, h2, h3 { font-family: var(--font-display); letter-spacing: -0.02em; line-height: 1.25; }
    .kicker { font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--accent); text-transform: uppercase; }
    .lead { font-size: 16px; color: var(--ink-2); }
    .ref { font-family: var(--font-mono); font-size: 12px; color: var(--muted); }
    .metaphor { margin: 14px 0; padding: 10px 14px; border-inline-start: 3px solid var(--accent); background: var(--accent-bg); border-radius: 0 8px 8px 0; }
    .fig { margin: 16px 0; padding: 12px; border: 1px solid var(--line); border-radius: 10px; background: var(--sunk); }
    figcaption { font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--ink-2); margin-bottom: 8px; }
    svg.primer-svg { display: block; width: 100%; height: auto; }
    .svg-title { fill: var(--ink); font-family: var(--font-display); }
    .svg-label { fill: var(--ink-2); font-family: var(--font-body); }
    .svg-muted { fill: var(--muted); font-family: var(--font-body); }
    .svg-ink2 { fill: var(--ink-2); }
    .svg-mono { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }
    .svg-accent { fill: var(--accent); } .svg-ok { fill: var(--ok); } .svg-warn { fill: var(--warn); } .svg-err { fill: var(--err); }
    pre { margin: 10px 0 0; padding: 10px 12px; background: var(--surface); border: 1px solid var(--line); border-radius: 8px; font-family: var(--font-mono); font-size: 12px; overflow-x: auto; }
    .quiz { margin-top: 14px; padding: 12px 14px; border: 1px solid var(--ok); background: var(--ok-bg); border-radius: 8px; font-size: 14px; }
    .explain { font-size: 13px; color: var(--ink-2); margin-bottom: 0; }
    @media print { body { background: #fff; } .chapter { page-break-before: always; border: none; padding: 0; } .cover { border: none; page-break-after: always; } }
  </style>
</head>
<body>
  <main>
    <header class="cover">
      <div class="kicker">TypeRail Interactive Book · Complete Edition (19/19 Chapters)</div>
      <h1>${esc(title)}</h1>
      <p class="lead">${vi ? 'Bản sách hoàn chỉnh tự chứa 38 sơ đồ SVG Trước/Sau, bảng thuật ngữ 25 khái niệm và bài kiểm tra nhanh. Mở trình duyệt bấm Cmd+P để xuất PDF.' : 'Complete print-ready edition with 38 static-first Before/After SVGs, 25-concept glossary, and Mini-Checks. Press Cmd+P to save as PDF.'}</p>
      <p class="ref">Sources: Functional Programming Made Easier (Charles Scalfani, Ch 1–30) · Domain Modeling Made Functional (Scott Wlaschin, Ch 1–13)</p>
    </header>
    <section class="glossary">
      <h2>${vi ? 'Bảng thuật ngữ thống nhất (25 khái niệm)' : 'Ubiquitous Glossary (25 Concepts)'}</h2>
      <ul>${glossary.concepts.map((g) => `<li><strong>${esc(g.term[lang])}:</strong> ${esc(g.definition[lang])}</li>`).join('')}</ul>
    </section>
    ${chaptersHtml}
  </main>
</body>
</html>`;
  return { html, svgCount };
}

const outDir = join(root, 'book-dist');
mkdirSync(outDir, { recursive: true });
const summary = [];
for (const lang of ['en', 'vi']) {
  const code = lang.toUpperCase();
  const md = buildMarkdown(lang);
  const { html, svgCount } = buildHtml(lang);
  writeFileSync(join(outDir, `TypeRail-Book-${code}.md`), md);
  writeFileSync(join(outDir, `TypeRail-Book-${code}.html`), html);
  summary.push({ lang: code, mdWords: md.split(/\s+/).filter(Boolean).length, mdBytes: Buffer.byteLength(md), htmlBytes: Buffer.byteLength(html), embeddedSvgs: svgCount });
}
console.log(JSON.stringify({ ok: true, outDir, chaptersCompiled: allChapters.length, glossaryTerms: glossary.concepts.length, files: summary }, null, 2));

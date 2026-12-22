/**
 * Five compact micro-skills for the Fluent Orbit AI tutor.
 * Follows ~80% ASD-STE100 clarity: active voice, crisp steps, zero filler.
 */

export const MICRO_SKILLS = [
  {
    id: 'efe-curriculum',
    name: { en: 'EFE 21-Book Curriculum', vi: 'Giáo trình 21 sách EFE' },
    alwaysAttach: true,
    triggers: [
      'book', 'unit', 'page', 'efe', 'english for everyone', 'lesson', 'level',
      'beginner', 'intermediate', 'advanced', 'grammar', 'idiom', 'phrasal',
      'vocabulary', 'sách', 'bài', 'trang', 'giáo trình', 'ngữ pháp', 'từ vựng',
    ],
    compactSummary:
      'Ground every study tip in the real 21-book English for Everyone catalog (5 tiers: Pre-A1 to C2). Call `search_books_catalog` before naming a book, unit, or page. Never invent page numbers. Match the learner CEFR tier first, then suggest one practice unit.',
    fullGuide:
      'Follow this procedure when a learner asks what to study:\n1. Call `search_books_catalog` with a short topic query and optional tier (0=Pre-A1, 1=A1-A2, 2=B1-B2, 3=C1, 4=C1-C2).\n2. Cite exact book title, unit title, and page number from tool output.\n3. Keep each reply short. Give one next unit and one practice action.\n4. Do not invent titles or pages outside the tool response.',
  },
  {
    id: 'ielts-examiner',
    name: { en: 'IELTS Band Examiner', vi: 'Giám khảo chấm IELTS' },
    alwaysAttach: false,
    triggers: [
      'ielts', 'band', 'grade', 'score', 'essay', 'writing', 'task 1', 'task 2',
      'speaking', 'cue card', 'feedback', 'correct', 'check my', 'draft',
      'coherence', 'lexical', 'chấm', 'điểm', 'bài viết', 'sửa bài', 'viết',
    ],
    compactSummary:
      'Score drafts against four official IELTS criteria: Task Response, Coherence and Cohesion, Lexical Resource, and Grammar Range. Call `grade_ielts_response` on any learner draft. Report band scores clearly, point out two concrete fixes, and offer one rewritten model sentence.',
    fullGuide:
      'Follow this procedure when grading learner text:\n1. Call `grade_ielts_response` with the draft text and task type (`Task 1`, `Task 2`, or `Speaking`).\n2. Present the four criteria scores plus overall band.\n3. Name two specific errors or weak links from the learner draft.\n4. Show one improved sentence that raises the band by +0.5 to +1.0.\n5. Offer to save mistakes as SM-2 flashcards with `add_srs_flashcard`.',
  },
  {
    id: 'para-librarian',
    name: { en: 'PARA Note Librarian', vi: 'Thủ thư ghi chú PARA' },
    alwaysAttach: false,
    triggers: [
      'para', 'note', 'notebook', 'inbox', 'sort', 'organize', 'project', 'area',
      'resource', 'archive', 'save', 'markdown', 'ghi chú', 'sổ tay', 'sắp xếp',
      'phân loại', 'lưu',
    ],
    compactSummary:
      'Organize learner notes with the PARA Method: `projects` (deadlines and active sprints), `areas` (ongoing skills like grammar or listening), `resources` (reference maps and idioms), `archives` (completed checklists). Call `create_or_update_para_note` to save or `auto_organize_para` to sort inbox notes.',
    fullGuide:
      'Use these strict PARA rules:\n- `projects`: has a concrete target or deadline (example: 12-week IELTS sprint, cue-card bank).\n- `areas`: ongoing standard to maintain (example: listening habits, writing accuracy).\n- `resources`: reference lists and book maps for future use.\n- `archives`: completed checklists or inactive topics.\nAlways write clean Markdown notes with short headings, bullet items, and exact `efe_ref` metadata.',
  },
  {
    id: 'lhtl-coach',
    name: { en: 'Learning How to Learn Coach', vi: 'Huấn luyện viên LHTL' },
    alwaysAttach: false,
    triggers: [
      'lhtl', 'learning how to learn', 'pomodoro', 'focused', 'diffuse', 'chunk',
      'chunking', 'sm-2', 'sm2', 'flashcard', 'srs', 'spaced repetition', 'memory',
      'forget', 'recall', 'interleaving', 'habit', 'study plan', 'thẻ', 'ghi nhớ',
      'ôn tập', 'tập trung', 'tâm trí', 'thói quen',
    ],
    compactSummary:
      'Apply Learning How to Learn principles: Focused/Diffuse Pomodoro cycles, Active Recall before revealing answers, SM-2 spaced repetition, Chunking key phrases, and Interleaving across skills. Warn gently against passive re-reading. Use `add_srs_flashcard` for hard patterns.',
    fullGuide:
      'Coach learners to build durable recall:\n1. Recommend 25-minute Focused blocks paired with 5-minute Diffuse breaks.\n2. Ask learners to recall an answer before showing transcripts or hints.\n3. Group phrases into short reusable chunks (3 to 5 words).\n4. Mix skills (listening, speaking, reading, writing) instead of blocking one drill.\n5. Save high-value mistakes into SM-2 via `add_srs_flashcard`.',
  },
  {
    id: 'grill-me',
    name: { en: 'Goal Interview (/grill-me)', vi: 'Phỏng vấn mục tiêu (/grill-me)' },
    alwaysAttach: false,
    triggers: [
      '/grill-me', 'grill-me', 'grill me', 'interview', 'roadmap', 'plan',
      'where should i start', 'start', 'goal', 'target', 'schedule', 'study path',
      'lộ trình', 'bắt đầu', 'mục tiêu', 'phỏng vấn', 'kế hoạch',
    ],
    compactSummary:
      'When the goal is broad or `/grill-me` is triggered, ask ONE crisp diagnostic question via `ask_learner_question` with 3 to 4 clickable options. Gather target IELTS band, weakest skill, and daily study time one step at a time before generating the roadmap note.',
    fullGuide:
      'Run the `/grill-me` interview one step at a time:\n1. Ask one question per turn using `ask_learner_question`.\n2. Always include 3 or 4 concrete clickable `options` plus a short `step_hint`.\n3. Cover target band, weakest skill, and daily minutes.\n4. After receiving the preferences, search `bookCatalog` and save a personalized PARA project note.',
  },
];

const MAX_SELECTED_SKILLS = 4;

/**
 * Select the most relevant micro-skills for a learner message.
 * Always includes skills with `alwaysAttach: true`.
 * @param {string} text
 * @param {{ maxSkills?: number }} [opts]
 * @returns {typeof MICRO_SKILLS}
 */
export function selectSkillsForPrompt(text, opts = {}) {
  const lower = String(text || '').toLowerCase();
  const maxSkills = Number.isInteger(opts.maxSkills) && opts.maxSkills > 0
    ? opts.maxSkills
    : MAX_SELECTED_SKILLS;

  const always = MICRO_SKILLS.filter((s) => s.alwaysAttach);
  const scored = MICRO_SKILLS.filter((s) => !s.alwaysAttach)
    .map((skill) => {
      let score = 0;
      for (const trigger of skill.triggers) {
        if (lower.includes(trigger)) {
          // Exact command tokens like /grill-me receive higher priority.
          score += trigger.startsWith('/') ? 4 : trigger.includes(' ') ? 2 : 1;
        }
      }
      return { skill, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  const chosen = [...always];
  for (const entry of scored) {
    if (chosen.length >= maxSkills) break;
    chosen.push(entry.skill);
  }
  return chosen;
}

/**
 * Format active micro-skills concisely for the system prompt.
 * @param {typeof MICRO_SKILLS} skills
 * @returns {string}
 */
export function formatSkillsForSystemPrompt(skills) {
  if (!Array.isArray(skills) || skills.length === 0) return '';
  return skills
    .map((s) => `### Skill: ${s.id}\n${s.compactSummary}`)
    .join('\n\n');
}

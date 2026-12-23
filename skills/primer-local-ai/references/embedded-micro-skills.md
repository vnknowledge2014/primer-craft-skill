# Embedded Tutor Micro-Skills Reference

Keep each micro-skill's `compactSummary` tiny (~150–250 tokens) and lazy-load `fullGuide` only via `load_skill{skill_id}`:

| Micro-Skill ID | Trigger | Core Contract |
|---|---|---|
| `site-curriculum` | `alwaysAttach: true` | Ground every answer in verified SQLite IDs via `get_sitemap` (L0) → `search_knowledge` (L1) → `get_lesson_detail` (L2). Never fabricate links or chapter IDs. |
| `ste100-clarity` | `alwaysAttach: true` | Karpathy's 80% ASD-STE100: active voice, `<= 20w` procedure, `<= 25w` explanation, max 1 plain analogy per concept, exact glossary terms, zero filler. |
| `grill-me` | `/grill-me`, "roadmap", "lộ trình" | Ask **ONE** question/turn via `ask_learner_question` (2–4 clickable options, recommended first, `step_hint` like `"1/4"`), pause via AG-UI `interrupt`, then persist a 6–12 step roadmap in SQLite. |
| `diagram-design` | `/diagram`, "draw", "vẽ" | Emit `render_diagram` capped at `<= 9` nodes, `<= 12` edges, `<= 2` focal nodes; drop displaced edge items cleanly in validator. |
| `tech-me` | `/tech-me`, "compare", "so sánh" | Separate confirmed facts from assumptions, give 2–3 viable options, and state measurable revisit triggers. |
| `socratic-tutor` | Wrong answer, "hint", "gợi ý", "giải giúp" | Khanmigo guardrail: **never blurt final answers on turn 1**. Turn 1: warm check + 1 guiding question. Turn 2: worked micro-analogy. Turn 3: co-solve + 1-click "Patch the Gap" prerequisite detour. |

## Core SQLite Tables for Tutor Persistence
- `learner_profile` (`os_target`/`target_track`, `experience_level`, `goals`, `preferred_locale`)
- `roadmaps` + `roadmap_steps` (`phase`, `title`, `rationale`, `lesson_id`, `command_hint`, `status`)
- `chat_sessions` + `chat_messages` (`tool_calls_json`, `diagram_spec_json`, `question_spec_json`, `active_skills_json`)
- `knowledge_index` (`id`, `kind`, `title_en`, `title_vi`, `summary_en`, `summary_vi`, `route_or_url`)
- `ai_config` (`provider_mode`, `base_url`, `model`, `system_style`, `temperature`, `enabled_skills_json`)

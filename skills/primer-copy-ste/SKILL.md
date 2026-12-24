---
name: primer-copy-ste
user-invocable: false
description: Author and lint clear, translatable micro-copy for interactive learning primers using all 9 sections of ASD-STE100 Simplified Technical English, taste-copywriting anti-slop rules, concrete physical metaphors, and bilingual EN/VI structure. Use when writing lesson steps, warnings, buttons, checklists, or linting UI copy.
---

# Primer Copy STE — Simplified Technical English & Anti-Slop Copy

Write crisp, unambiguous learning copy that translates cleanly across 20+ languages and reads effortlessly on desktop and mobile. Combines `ASD-STE100`, `taste-copywriting`, and Dilum's plain physical metaphors.

## Prerequisites

- Rust CLI `primer` on `PATH` (`primer lint-ste` and `primer book`).
- Structured lesson JSON (`src/content/lessons.json`) or Markdown/HTML text.
- Read `references/ste100-rules.md` and `references/copy-slop-banlist.md`.

## Usage

### Step 1: Write Procedures and Descriptions Under STE Limits

Apply the two hard sentence budgets:
- **Procedural sentences** (telling the learner what to click/do): **<= 20 words**, imperative active voice, **one action per sentence**, condition before command.
- **Descriptive sentences** (explaining how it works): **<= 25 words**, one topic per sentence, active voice, max 6 sentences per paragraph.

### Step 2: Enforce One Word, One Meaning & Concrete Metaphors

Pick one approved term per part and never swap synonyms (`mainspring`, not alternating `coil/motor/spring`). Limit noun clusters to `<= 3` nouns. Keep one grounded physical analogy (`"Think of a wire as a pipe"`).

### Step 3: Place Safety Warnings Before Actions

In Fault Labs or electrical/mechanical steps, write **Warning** / **Caution** lines *before* the step that triggers risk, naming the hazard and the safe recovery move.

### Step 4: Growth-Mindset Tone, Action Buttons & Diff Pills

- **Khan-style coaching**: Warm, specific feedback (*"Not quite yet — check arrow 2"*, never *"Wrong!"*, *"Obviously"*, or *"Trivial"*).
- Buttons: `2–4` words, verb + object (`Wind spring`, `Reset view`, `Run check`).
- `What changed` pills: literal diffs (`+Escape wheel`, `~Torque: 840 uN.m`, `-Lock`).

### Step 5: Lint Automatically

```bash
primer lint-ste src/content/lessons.json
# Optional: compile bilingual static-first Markdown + print HTML book
primer book --input src/content/lessons.json --out-dir dist/book
```

Fix every word-count error and banned slop word, then re-run until exit code `0`.

## Error Handling

| Error | Cause | Fix |
|-------|-------|-----|
| Procedural sentence > 20 words | Two commands joined by `and` or `then` | Split into two short imperative sentences |
| Descriptive sentence > 25 words | Stacked relative clauses | Break into two active-voice sentences |
| Banned slop word flagged | Generic hype word (`seamless`, `robust`, `unlock`) | Replace with concrete fact, count, or step |
| Passive voice warning | Hidden actor (`is turned by`) | Name the actor (`The gear turns the wheel`) |

## Anti-Patterns

- Do NOT drop articles (`the`, `a`, `an`) just to squeeze under the word cap.
- Do NOT write marketing fluff, setup questions, or hype adjectives in technical lessons.
- Do NOT swap synonyms for the same component across lessons (hurts translation and recall).
- Do NOT bury fault warnings inside paragraph endings; place them before the action.
- Do NOT write long prose blocks (> 55 words) inside a single interactive step card.

## Examples

### Basic Example

- **Bad**: `Simply leverage the regulator lever in order to effortlessly optimize oscillation frequency and unlock superior accuracy.` (16 words, slop + vague)
- **Good (STE)**: `Move the regulator lever right to shorten the hairspring and make the watch run faster.` (15 words, exact action + effect)

### Advanced Example

In `src/content/lessons.json`, each step stores `procedure`, `description`, `warning` (optional), `changed[]`, and `en`/`vi` pairs. Running `primer lint-ste` scans every English `procedure` (`<= 20w`), `description` (`<= 25w`), `warning`, and `summary`, checks zero slop words, and emits JSON results.

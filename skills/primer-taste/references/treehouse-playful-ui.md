# Friendly Treehouse Campus UI (`teamtreehouse.com` Inspired)

Warm, approachable, playful learning interface distilled from real `teamtreehouse.com` public design signals (`Quicksand` rounded display headings, `Work Sans` readable body copy, friendly Leaf Green primary action, and color-coded Learning Tracks) — tightened so **every** text token passes **WCAG 2.1 AA (`>= 5.15:1`)** in both Light and Dark themes.

## 1. Verified Color System (WCAG 2.1 AA Checked)

### Light Theme — Friendly Campus (Default)
```css
:root, [data-theme="light"] {
  color-scheme: light;
  --paper: #f7faf8;         /* Soft mint-tinted off-white canvas */
  --paper-raised: #ffffff;  /* Crisp rounded Track & Stage cards */
  --paper-sunk: #ebf2ee;    /* Warm inset wells, code trays, pill tracks */
  --ink: #1e293b;           /* 13.92:1 on --paper */
  --ink-2: #475569;         /* 7.21:1 on --paper */
  --accent: #157a3d;        /* 5.15:1 on --paper; #fff text 5.41:1 (Treehouse Leaf Green) */
  --accent-lip: #0f5c2e;    /* 2px tactile bottom lip on primary buttons */
  --link: #0b6699;          /* 5.92:1 on --paper (Ocean Blue) */
  --ok: #157a3d;            /* 5.15:1 on --paper */
  --warn: #8c4f00;          /* 6.18:1 on --paper (Marigold Amber) */
  --rule: rgba(30, 41, 59, 0.12);
  --rule-strong: rgba(30, 41, 59, 0.22);
}
```

### Dark Theme — Friendly Evening Slate
```css
[data-theme="dark"] {
  color-scheme: dark;
  --paper: #16202a;         /* Calm warm slate (never harsh pure black) */
  --paper-raised: #1e2b38;  /* Raised Track & Stage cards */
  --paper-sunk: #0f1720;    /* Inset wells & code blocks */
  --ink: #eef4f8;           /* 14.86:1 on --paper */
  --ink-2: #b8c7d6;         /* 9.56:1 on --paper */
  --accent: #34d399;        /* 8.57:1 on --paper */
  --accent-lip: #1ea674;
  --link: #56b4e9;          /* 7.14:1 on --paper */
  --ok: #34d399;
  --warn: #ffd247;          /* 11.43:1 on --paper */
  --rule: rgba(238, 244, 248, 0.12);
  --rule-strong: rgba(238, 244, 248, 0.24);
}
```

## 2. Topic-Coded Track Band Palette
Assign **one** thematic color to each Learning Track / course card cap so beginners build an instant visual map (never mix all 5 hues inside a single SVG diagram!):

| Subject Domain | Light Hue (`>= 5.15:1`) | Dark Hue (`>= 7.09:1`) |
|---|---|---|
| Core / Web / Fundamentals | Leaf Green `#157a3d` | Mint `#34d399` |
| Systems / CS / Data | Ocean Blue `#0b6699` | Sky `#56b4e9` |
| AI / Logic / Math | Violet `#6a42a3` | Lavender `#c09cf5` |
| Design / Creative / Media | Coral Berry `#b42b58` | Blossom `#ff82ab` |
| Practice / Challenges / Labs | Marigold Amber `#8c4f00` | Gold `#ffd247` |

## 3. Typography Stack
```css
:root {
  --font-display: "Quicksand", "Nunito", ui-rounded, system-ui, sans-serif; /* 600-700 warm rounded */
  --font-sans: "Work Sans", "Inter", system-ui, -apple-system, sans-serif;    /* 400-600 clean body */
  --font-mono: "JetBrains Mono", ui-monospace, "SF Mono", monospace;          /* code/telemetry ONLY */
}
```
Always load with `display=swap` and asynchronous `<link rel="preload" as="style" onload="...">`.

## 4. Track Card & Tactile Button Anatomy
- **Track Cap Card**: `12–16px` border radius, flat `1px solid var(--rule-strong)` frame, **solid `6–8px` topic-colored top strip** (visual grouping at a glance).
  - Header row: simple friendly rounded SVG icon + difficulty pill (`Beginner` / `Intermediate`) + estimated duration (`5 min`).
  - Body: title (`Quicksand 700`), 1-sentence plain goal (`Work Sans`).
  - Footer: **stage progress dots** (`● ● ◐ ○ ○`) showing Khan mastery states (`Attempted` / `Familiar` / `Proficient` / `Mastered`) + crisp action button.
- **Tactile Primary Button**: `10px` radius, `border-bottom: 2px solid var(--accent-lip)` giving a playful physical keycap press feel (`:active { transform: translateY(1px); border-bottom-width: 1px; }`).
- **Warm Empty & Milestone States**: Encouraging plain message + friendly geometric SVG spot illustration when a learner unlocks `Mastered` or starts fresh — zero confetti spam or fake XP counters.
- **Distraction-Free Lesson Mode**: Collapse extra navigation chrome during active practice steps so only the live stage, step card, Hint/Socratic button, and Undo stay in focus.

## 4b. Zero-Emoji UI Chrome
- **Never** place OS color emojis inside navigation links, buttons, tabs, badges, headings, or empty states (they clash across platforms, break vertical baselines, and cheapen studio craft).
- Ship **one unified inline SVG icon set** (`viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `stroke-width="1.75"`, rounded caps/joins, `aria-hidden="true"`).
- Reserve monochrome typographic glyphs (`★`, `✓`, `✗`, `✕`, `○`, `◔`, `◐`, `●`, `← → ↑ ↓`, `⌘`, `′`, `×`, `·`) for prose/telemetry only, and use simple geometric CSS-variable SVGs for empty/welcome spot illustrations.
- Enforce automatically with `primer verify-svg index.html styles.css src/**/*.js` (`ui_emojis_found: 0`).

## 5. When to Choose Which Visual Archetype
- Use **Friendly Treehouse Campus** for beginner-friendly tracks, multi-course roadmaps, youth/non-tech learners, languages, coding fundamentals, and guided mastery hubs.
- Use **Archival Paper** for engineering manuals, hardware cutaways, and dense reference books.
- Use **Dark Blueprint** for low-level packets, telemetry, shaders, and night-mode tools.

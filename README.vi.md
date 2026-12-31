# Primer Craft v3.1.0 — Bộ Skill SOTA Tạo Ứng Dụng Học Tập Trực Quan

> [English](README.md) | **Tiếng Việt** | [Website, Phim ra mắt & Demo trực tiếp](https://vnknowledge2014.github.io/omni-primer-craft-skill/) | [Bản phát hành](https://github.com/vnknowledge2014/omni-primer-craft-skill/releases)

[![CI](https://github.com/vnknowledge2014/omni-primer-craft-skill/actions/workflows/ci.yml/badge.svg)](https://github.com/vnknowledge2014/omni-primer-craft-skill/actions/workflows/ci.yml)
[![Pages](https://github.com/vnknowledge2014/omni-primer-craft-skill/actions/workflows/pages.yml/badge.svg)](https://vnknowledge2014.github.io/omni-primer-craft-skill/)
[![Release](https://img.shields.io/github/v/release/vnknowledge2014/omni-primer-craft-skill)](https://github.com/vnknowledge2014/omni-primer-craft-skill/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Một lệnh duy nhất (`/primer <ý tưởng>`), CLI Rust thuần `std` 100% (`primer`, 11 lệnh con), 13 skill hạng A (chắt lọc OpenSpec × toàn bộ 17 repo `bmad-code-org`), kiến trúc sống sót `$0/tháng`, gia sư AI chạy cục bộ và hỗ trợ đa nền tảng.**

Primer Craft v3.1.0 biến bất kỳ cuốn sách, file PDF, kiến thức kỹ thuật hoặc ý tưởng nào thành ứng dụng học tập tương tác (*"học mà chơi, chơi mà học"*) vượt xa [dilum.dev/primers](https://dilum.dev/primers) — giúp người **non-technical** chỉ cần gõ một lệnh mà không phải học thuộc từng skill con hay tốn tiền server trước khi có người dùng thật.

---

## Điểm đột phá của bản SOTA v3.1 duy nhất

- **100% Rust cho toàn bộ công cụ/script**: Đã xóa sạch toàn bộ script Python/Bash/Node cũ trong `skills/`. Một binary Rust duy nhất (`primer`, Rust 2024, `#![forbid(unsafe_code)]`, **0 crate phụ thuộc ngoài**) gánh trọn việc định tuyến, kiểm tra ngữ cảnh, lint STE100, kiểm định hình học SVG, đo Lighthouse median, xuất sách EN/VI, đóng gói Chat Pack, benchmark eval và cài đặt đa AI host.
- **Một lệnh `/primer` + `/grill-me` thông minh**: Người dùng non-tech chỉ gõ `/primer <ý tưởng>`. `primer plan` tự quét thư mục hiện tại trước, bỏ qua phỏng vấn nếu ý tưởng đã rõ, và chỉ hỏi **1 câu mỗi lượt** (tối đa 3–4 câu, ngôn ngữ đời thường, luôn đặt phương án **(Khuyên dùng)** lên đầu) khi thực sự thiếu nhánh làm đổi kiến trúc.
- **Phân tích tự động BMAD v7 × OpenSpec (ẩn hoàn toàn dưới `/primer <prompt>`)**: `primer spec` tự nhận diện `brownfield` vs `greenfield`, phân luồng **Fast-Lane** (`skip_specs: true`) vs **Full-Depth** (`proposal`, delta `specs/`, `design`, `tasks`), gán mức rủi ro TEA `P0–P3`, xác minh 3 chiều (`PASS | CONCERNS | WAIVED | FAIL`), lưu cảnh báo vào `.primer/deferred.jsonl`, và gộp delta vào spec sống khi archive.
- **Kỷ luật quy trình học từ `/bmad` (không copy phần rườm rà)**: Bảng tín hiệu định tuyến, tùy biến dự án qua `.primer/rules.md` không cần fork, 2 chế độ **Flash-Strict** (tối đa 1 skill/bước) & **Frontier** (tối đa 2 skill/bước), và vòng lặp sửa lỗi có chặn trần **RALPH (`max 3` → `HALT`)** qua `primer loop retry`.
- **Triết lý bài giảng Khan Academy Mastery**: Chu trình nguyên tử 5 nhịp (`Intuition -> Worked -> Faded -> Guided -> Interleaved Mastery`), 4 cấp độ (`Attempted -> Familiar -> Proficient -> Mastered`), đồ thị tiên quyết + lối rẽ **"Patch the Gap"**, gia sư Socratic 3 lượt kiểu Khanmigo (không lộ đáp án ở lượt 1) và văn phong growth mindset ấm áp.
- **Giao diện gần gũi, vui nhộn kiểu Team Treehouse (`teamtreehouse.com`)**: Archetype thứ 6 (`Quicksand` + `Work Sans`, xanh lá Leaf Green `#157a3d`/`#34d399` đạt chuẩn WCAG AA `>= 5.15:1`, thẻ Track bo góc có dải màu chủ đề + chấm tiến độ từng chặng + nút bấm nổi `2px` xúc giác) song hành cùng Archival Paper & Dark Blueprint.
- **Gia sư AI chạy cục bộ (`$0` tiền API cho chủ dự án)**: Đúc kết trực tiếp từ `learn-rs` & `nixus-survival` — Ollama Local (dùng được cả model `:cloud` trên GitHub Pages tĩnh), edge proxy BYOK `/api/ollama-cloud` allowlist đúng 5 path, **bắt buộc dự phòng offline 100%**, tường lửa chống prompt injection `<untrusted>`, truy xuất SQLite 3 tầng L0/L1/L2, và `/grill-me` runtime bằng thẻ chọn nhanh (AG-UI interrupt).
- **Kiến trúc sống sót `$0/tháng` (Zero-Cost Survival)**: Tầng 0 chạy hoàn toàn trên Cloudflare Pages / GitHub Pages / Vercel Hobby + **SQLite WASM (`sql.js`) + IndexedDB** (kèm xuất/nhập `.db` 1-click) + chia chunk WASM `<= 16 MiB` lưu Cache API + SVG/3D thủ tục/WebAudio (0 egress) và chỉ mở rộng lên Tầng 1/2 khi đạt ngưỡng đo lường rõ ràng.
- **Một lõi thuần (`ActionIntent`) → 5 nền tảng**: Web/PWA (`$0` mặc định), Chat-Lite 1 file HTML ([`packs/primer-chat-pack.md`](packs/primer-chat-pack.md), `< 2,500` token), Desktop (**Tauri v2** Rust ~5 MB, gọi Ollama trực tiếp không vướng CORS), Mobile (PWA trước → Capacitor/Tauri v2), và Smart TV **10-foot UI** (điều hướng D-pad cho Android TV / LG webOS / Samsung Tizen; rẽ nhánh trung thực sang **Flutter** nếu cần Apple TV `tvOS` vì tvOS không có `WKWebView`).
- **Nhánh tùy chọn Tier L/XL (`Rust WASM` + `Effect-TS`)**: Giữ nhẹ ~80% ứng dụng ở Tier S/M (`HTML/SVG` hoặc `Vite + TS`). Chỉ bật **Rust Pure Core -> `.wasm` Worker** khi tính toán nặng / dùng chung core với Tauri v2, và chỉ bật **Effect-TS** (`effect` v3 stable) cho app điều phối bất đồng bộ nặng trên mô hình Frontier (AI 4 chế độ, Worker, WASM chunk, SQLite `Schema`). `primer plan` tự cảnh báo nếu dùng Effect-TS ở `--model-tier flash` hoặc `chat-lite`.

---

## Cài đặt nhanh

**Cách A — Tải binary dựng sẵn (không cần cài Rust):** Tải bản `primer` tương ứng Linux (`x86_64`), macOS (`aarch64` / `x86_64`) hoặc Windows (`x86_64`) tại [GitHub Releases](https://github.com/vnknowledge2014/omni-primer-craft-skill/releases/latest), đối chiếu mã băm bằng `SHA256SUMS.txt` rồi đưa vào `PATH`.

**Cách B — Biên dịch từ mã nguồn:**

```bash
# 1. Clone repo và biên dịch/cài binary Rust CLI `primer` (0 dependencies ngoài)
git clone https://github.com/vnknowledge2014/omni-primer-craft-skill.git && cd omni-primer-craft-skill
cargo install --path crates/primer-cli --force

# 2. Cài toàn cục cho Omni + Claude Code + Cursor + Codex + Qwen + .agents
primer install --skills-dir skills --targets omni,claude,cursor,codex,qwen,agents

# Hoặc cài theo project cho cả 6 host (gồm Copilot .github/prompts/primer.prompt.md):
primer install --skills-dir skills --targets hosts --project-dir /duong/dan/du-an
```

`/primer` là lệnh slash duy nhất hiển thị trên mọi host; 12 skill chuyên môn con (`user-invocable: false`) được tự động nạp ngầm khi cần.

**Không dùng IDE / Chỉ dùng ChatGPT, Claude, Gemini?** Sao chép [`packs/primer-chat-pack.md`](packs/primer-chat-pack.md) (`< 2,500 token`) dán vào Custom GPT / Projects / Gems rồi gõ `/primer <chủ đề bạn muốn dạy>`.

---

## 11 Lệnh Rust CLI (`primer`)

| Lệnh | Công dụng |
|---|---|
| `primer plan` | Định tuyến tất định, quét workspace, dò context gap `/grill-me`, cấy chuỗi skill vào `PLAN.md` + `.primer/workflow.json` (đã sửa song ngữ Việt–Anh) |
| `primer spec` | Engine OpenSpec × BMAD v7 tự động: `init`, `analyze --scaffold`, `validate --strict`, `verify --record-deferred`, `archive`, `status` |
| `primer loop` | Nhật ký bền vững `.primer/journal.json` (giữ gọn 3 pass gần nhất) + **RALPH retry max 3** |
| `primer check-design` | Kiểm tra `DESIGN.md` 9 mục (`<= 2,400 chars`, tương phản WCAG AA `>= 4.5:1`) |
| `primer lint-ste` | Kiểm định ASD-STE100 (`<= 20 từ` thủ tục, `<= 25 từ` mô tả, 46 từ AI slop) |
| `primer verify-svg` | Kiểm tra SVG truy cập, đường nối vuông góc, chống đè node, tương phản CSS lồng nhau và **chặn emoji hệ điều hành trong UI chrome** (`.html`/`.css`/`.js`/`.ts`) |
| `primer audit` | Chạy Google Lighthouse N lần trên Chrome headless và lấy median Performance bằng Rust thuần |
| `primer book` | Biên dịch JSON song ngữ `en`/`vi` thành `BOOK.<lang>.md` + bản in `book-<lang>.html` |
| `primer pack-chat` | Đóng gói Chat-Ready Pack `< 2,500 token` (`packs/primer-chat-pack.md`) |
| `primer eval` | Kiểm định 13 skill (**0 script ngoài Rust**, **0 link chết**), **36 test định tuyến**, và **12 bài thử đột biến** (gồm chặn emoji UI) |
| `primer install` | Cài `/primer` + 12 skill con ẩn (`user-invocable: false`), dọn `primer-craft/` cũ và tạo wrapper `/primer` bản địa cho `cursor`, `codex`, `copilot`, `qwen` (`hosts`/`all`) |

---

## 13 Skill SOTA

| Skill | Vai trò |
|---|---|
| `primer` (`skills/primer/`) | Cổng duy nhất `/primer` (BMAD v7 × OpenSpec + `/grill-me` + Flash/Frontier) |
| `primer-spec` | Tự động tạo delta spec, kiểm tra xung đột song song, xác minh TEA `P0–P3`, deferred ledger & archive |
| `primer-architect` | Chọn lineage (`2D`/`3D`/`Hybrid`), Pure Core + `ActionIntent`, so sánh stack, ADR-001 |
| `primer-zero-cost` | Stack sống sót `$0/tháng`, SQLite WASM + IndexedDB, chunk WASM `<= 16 MiB`, ngưỡng nâng cấp |
| `primer-local-ai` | Ollama cục bộ + proxy BYOK 5 path + offline fallback + tường lửa `<untrusted>` + `/grill-me` runtime |
| `primer-platforms` | Web/PWA, Chat-Lite, Tauri v2, Mobile, Smart TV 10-ft (nhánh Flutter cho `tvOS`) |
| `primer-design-md` | Đặc tả `DESIGN.md` 9 mục siêu gọn (`<= 2,400 chars` / `~600 tokens`) |
| `primer-taste` | Bảng màu Archival Paper & Dark Blueprint, phân cấp chữ, chuẩn mobile `>=48px` & TV `>=24px` |
| `primer-diagrams` | Sơ đồ SVG 2D chuẩn biên tập, lưới 4px, 6 luật connector, truy cập đầy đủ |
| `primer-sim-3d` | Mô phỏng 3D Three.js lazy-load, cutaway, bung linh kiện, dự phòng 2D cho TV/máy yếu |
| `primer-play` | Đường cong dạy học Nintendo 4 bước, `ActionIntent`, Undo, Hint 3 tầng, Juice, WebAudio |
| `primer-copy-ste` | Văn phong 80% ASD-STE100 song ngữ EN/VI, chặn AI slop, biên dịch sách in |
| `primer-verify` | Cổng kiểm định Rust, Lighthouse median-of-3, playtest `before -> input -> after`, RALPH |

---

## Bốn Dự Án Minh Họa Đã Xây Bằng `primer-craft`

- **[`site/`](site/) & [`video/`](video/)** — Website sản phẩm trên GitHub Pages (`GSAP 3.15 + ScrollTrigger + Lenis 1.3.26 + Taste Skill Stage.js`), tích hợp **Phim ra mắt kiểu Apple 28s** (`video/launch-film/`) và **Video Demo 4 chương 36s** (`video/feature-demo/`) dựng bằng HTML/CSS/GSAP và xuất MP4 tất định qua [**HyperFrames**](https://github.com/heygen-com/hyperframes).
- **[`showcase/horology-lab/`](showcase/horology-lab/)** — Lab học cơ chế đồng hồ cơ 4 Hz (Lineage C Hybrid: SVG chuỗi năng lượng + 3D cutaway lazy-load + máy đo Timegrapher + 4 bài thực hành, Undo, Hint 3 tầng, Juice, WebAudio).
- **[`showcase/typerail-lab/`](showcase/typerail-lab/)** — Sách & Lab tương tác song ngữ EN/VI **19 chương** về PureScript + Lập trình hàm + Functional DDD (76 SVG tĩnh ưu tiên, 25 thuật ngữ, 3 Boss Arenas, Lighthouse `100/100/100/100`).
- **[`showcase/fluent-orbit/`](showcase/fluent-orbit/)** — Ứng dụng học tiếng Anh Novice→IELTS Master 4 kỹ năng dựa trên **21 sách *English for Everyone*** (`5,136` trang, `1,390` unit thật): Listening/Speaking/Reading/Writing, Sổ tay Markdown **PARA Method** có AI (`sql.js` WASM + IndexedDB), buồng lái ***Learning How to Learn*** (Focused/Diffuse, SM-2, Chunking, Interleaving), mascot Orbi kiểu Duolingo, kết nối Ollama local `gemma4:31b-cloud` + dự phòng offline, Lighthouse `95/100/100/100/75`, kèm [`SKILL_EVALUATION_REPORT.md`](showcase/fluent-orbit/SKILL_EVALUATION_REPORT.md).
- **[`showcase/english-coach/`](showcase/english-coach/)** — Gia sư tiếng Anh cá nhân hóa chạy local bằng Python stdlib + PyMuPDF + SQLite FTS5 trên **21 file PDF *English for Everyone*** giữ nguyên tại `~/Documents/study-english/Books` (`1,387` bài, `5,136` trang OCR): **Bài học tương tác 1:1** hỗ trợ **biên dịch multi-page 4 trang/phần + tự chia đôi chunk khi cắt cụt** (`num_ctx=24576`, `max_tokens=8192`, backoff retry), **tùy chọn biên dịch Tất cả / Một phần** (`all`, `roadmap`, `track`, `level`, `book`, `units`) trên API, UI (`#/roadmap`, `#/book`, `#/settings` có ETA & thống kê theo sách/nhóm) và CLI resumable `tools/precompile.py`, **5 Concept Lab animation + 6 dạng bài tập trực tiếp** + tab PDF phụ, **phỏng vấn AI `/grill-me` + xếp lớp thích ứng đa kỹ năng**, **APFS audio importer & map audio đủ 18/18 sách** (`49.102` track, chuẩn hóa NFKD/cụm từ, lọc UK/US, Range `206`, lặp A–B shadowing), giao diện Friendly Treehouse Campus (**0 emoji UI**), **ARD v0.9**, **`39/39` unit test**, và `qa_site.py` **`100.0/100`** (`F1`–`F13`, `63/63`).

---

## Kiểm chứng toàn bộ hệ thống

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
primer eval --skills-dir skills
primer check-design showcase/horology-lab/DESIGN.md
primer check-design showcase/typerail-lab/DESIGN.md
primer lint-ste showcase/typerail-lab/src/content/lessons.json
primer check-design showcase/fluent-orbit/DESIGN.md
primer lint-ste showcase/fluent-orbit/src/content/lessons.json
primer verify-svg showcase/horology-lab/dist/index.html
primer verify-svg showcase/typerail-lab/dist/index.html
primer verify-svg showcase/fluent-orbit/src/styles/tokens.css
primer check-design showcase/english-coach/DESIGN.md
primer verify-svg showcase/english-coach/web/index.html showcase/english-coach/web/styles-*.css showcase/english-coach/web/js/*.js
```

## Giấy phép

MIT — xem [LICENSE](LICENSE).

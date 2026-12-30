# English Coach — học tiếng Anh với gia sư AI, chạy trên máy bạn

Web app học tiếng Anh cá nhân hóa, dựng từ **21 cuốn English for Everyone** trong thư mục `Books/`
(1.387 bài · 5.136 trang), có gia sư AI qua **Ollama** (local hoặc `:cloud`). Không cần cài thêm gì, không tốn phí máy chủ.

## Chạy app

**Cách 1 — nhấp đúp** `start.command` trong Finder. Trình duyệt tự mở `http://127.0.0.1:8765`.
(Lần đầu macOS có thể hỏi quyền: chuột phải → Open.)

**Cách 2 — Terminal:**
```bash
cd showcase/english-coach    # hoặc từ gốc repo: python3 showcase/english-coach/server.py
python3 server.py            # mở http://127.0.0.1:8765
```

Kho sách PDF mặc định tự động trỏ tới `~/Documents/study-english/Books` (có thể ghi đè bằng biến môi trường `BOOKS_DIR`). Tất cả 21 cuốn sách PDF giữ nguyên bên ngoài repo Git; `data/library.db` và `data/learner.db` được `.gitignore`.

Cần: Python 3 + PyMuPDF (máy bạn đã có), Ollama đang chạy (`ollama serve` hoặc mở app Ollama).
Model cloud (`…:cloud`) cần đăng nhập Ollama một lần: `ollama signin`.

## Dùng thế nào (mỗi ngày ~20–30 phút)

1. **Lần đầu — Phỏng vấn AI `/grill-me` & Kiểm tra xếp lớp thích ứng (`#/diagnostic`)**: trả lời phỏng vấn AI 4 lượt (hoặc offline xác định), làm bài CAT A1–B2, nghe **4 đoạn audio DK thật**, luyện viết/nói ngắn để nhận hồ sơ CEFR từng kỹ năng (biểu đồ SVG) và tự động dựng lộ trình cá nhân hóa (**Roadmap v2**).
2. **Hôm nay** — kế hoạch vừa đủ số phút của bạn: ôn thẻ đến hạn → vá lỗ hổng → bài mới → viết.
3. **Trong mỗi bài — Bài học tương tác 1:1 (áp dụng trọn bộ 1.387 bài / 21 sách)**: sách PDF chỉ là **nguồn** biên dịch thành bài học tương tác qua Vision AI (`gemma4:31b-cloud`, `num_ctx=16384`) hoặc fallback offline xác định và lưu vĩnh viễn trong `ai_cache`. Gồm tab chính **Bài học tương tác 1:1**, tab **Bài tập Practice 1:1** (nếu sách có workbook đi kèm) và tab tham chiếu phụ **Trang sách gốc (PDF)**, tích hợp:
   - **Biên dịch chia phần multi-page (4 trang/phần)**: xử lý trọn vẹn cả **83 bài dài >4 trang (tối đa 12 trang, `l1`–`l4`, `jr`, `jrp`, `jrdict`, `gram`, `biz2`, `teach`)**, gộp dedup concept/bài tập và hiển thị badge `Trọn N/N trang · M phần`.
   - **Tùy biến theo từng loại sách & map audio đủ 18/18 sách**: tự điều chỉnh prompt cho giáo trình/practice, từ vựng/thành ngữ/cụm động từ (`vocab_deck` kèm bài tập), từ điển hình (`dict`, `jrdict` giữ `#num`), `jr5` (`Day 1..N`), ngữ pháp (`gram`/`gramp`) và tài liệu giáo viên (`teach`). Map audio phủ trọn `std`, `dict`, `jrdict`, `jr5`, chuẩn hóa NFKD (`café` → `cafe`), bỏ từ phụ (`"to brush your teeth"` → `brushteeth`) và ưu tiên giọng UK/US.
   - **5 Concept Lab có animation**: `polarity_flip` (Jigsaw lật cực tính), `slot_builder`, `contrast_matrix`, `timeline_machine` SVG, `vocab_deck` lật thẻ 3D (hiện `#num`).
   - **6 dạng bài tập làm trực tiếp**: `fill_blank`, `true_false` (kèm audio section DK), `word_bank`, `mcq`, `reorder`, `speak_aloud` (micro Web Speech).
   - **Tự động biên dịch nền, tùy chọn Tất cả / Một phần & CLI `precompile.py`**: `PrecompileManager` (1 worker nền tuần tự, tự chia đôi chunk `bisect` khi Vision chạm `max_tokens=8192`, backoff retry khi `429/5xx`). Hỗ trợ chọn phạm vi **Một phần / Tất cả** (`roadmap`, `book`, `track`, `level`, `units`, `all`) trực tiếp trên `#/roadmap`, `#/book/<id>`, `#/settings` (kèm thanh tiến độ + ETA + `by_book`/`by_track` + nút Dừng) và qua CLI `tools/precompile.py`. *(Trên máy hiện tại đã biên dịch sẵn **1.387/1.387 bài = 100%** bằng `gemma4:31b-cloud`: `3.337` Concept Lab, `4.242` mục / `26.028` bài tập tương tác, `18.491` thẻ lật 3D với `16.575` thẻ gắn MP3 gốc DK).*
   - **Chu trình 5 nhịp Khan SVG** (tự nâng mức thành thạo & lưu thẻ SM-2 khi nộp bài), **3 tầng gợi ý Socratic** (`H`), hoàn tác (`Ctrl+Z`), xếp lại (`R`), phím `[` / `]` chuyển bài.
4. **Audio gốc của sách (`tools/import_audio.py`)**: tổ chức thư viện audio DK cục bộ bằng macOS APFS copy-on-write (`clonefile`, ~0 GB dung lượng phụ) tại `~/Documents/study-english/Books/Audio/<mã-sách>/` (**49.102 track đang hoạt động trên 18/18 sách có audio**). Studio Audio Player hỗ trợ lọc giọng **UK/US**, Prev/Next, `Tự chuyển`, `preload="none"`, **HTTP Range (`206`)**, tua `±5s`, tốc độ `0.75×–1.25×` và **lặp A–B shadowing**.
5. **Ôn tập** — thẻ SM-2: phím Space lật thẻ, 1–4 để chấm (kèm âm thanh WebAudio nhẹ, mặc định tắt).
6. **Gia sư AI** — hỏi đáp, *nhập vai* hội thoại theo bài (có nút nói micro, nghe TTS và **Dừng** `AbortController`), *sửa câu*.
7. **Luyện viết** — tự lưu nháp trên máy; Coach chấm (hoặc kiểm tra lỗi ESL cơ bản offline mà không làm sai lệch thống kê), chỉ từng lỗi và gợi ý bài cần ôn.
8. **Tìm nhanh (`⌘K` / `Ctrl+K`)** — hộp thoại native `<dialog>` nhảy nhanh tới cả 8 màn hình hoặc tìm toàn văn 1.387 bài / 5.136 trang. Toàn bộ UI dùng **1 bộ icon SVG nét đơn `1.75px`** (0 emoji hệ điều hành). Trên di động (`<= 760px`), thanh tiện ích phía trên mở đủ Tìm nhanh, Luyện viết, Tiến độ và Sáng/Tối.

Mức độ bài: ○ chưa học → ◔ đã mở → ◐ quen (≥60%) → ● thành thạo (≥80%, không gợi ý) → ★ làm chủ (qua thử thách trộn bài cũ).

## AI được cá nhân hóa ra sao

- Prompt luôn kèm hồ sơ (trình độ, mục tiêu, nghề, sở thích) + kỹ năng bạn hay sai → ví dụ và bài luyện gần với bạn.
- Nội dung lấy từ **chính trang sách** của bài (chữ gốc + OCR); AI chỉ được dẫn link tới bài có thật.
- Gia sư không đưa đáp án bài tập ngay lần đầu (hỏi gợi mở trước).
- Mọi tóm tắt / bộ câu hỏi đã tạo được lưu lại. Khi Ollama chưa bật **và** chưa có bản lưu, `coach/offline.py` tự tạo tóm tắt, bài luyện **3 tầng gợi ý Socratic**, và kiểm tra lỗi viết cơ bản trực tiếp từ sách gốc (`offline_fallback: true`).

### Kết quả kiểm thử model trên máy này (Intel i9, CPU)

| Model | Tốc độ | Chất lượng | Gợi ý |
|---|---|---|---|
| `gemma4:31b-cloud` | ~2 giây/lần | JSON chuẩn, tiếng Việt tự nhiên, không lỗi kiến thức | **Mặc định** |
| `deepseek-v4.1-flash:cloud`, `glm-5.3:cloud`, `kimi-k3:cloud` | 2–8 giây | Tốt, đôi khi đổi tên trường JSON (app đã tự xử lý) | Thay thế |
| `gemma4:e4b` (local) | ~60–70 giây/lần | Câu hỏi dùng được, phần “lỗi hay gặp” kém chính xác | Khi offline |

Đổi model trong **Cài đặt → AI**. Tự đo lại: `python3 tools/eval_ai.py --models gemma4:e4b,gemma4:31b-cloud --units l1-001,l3-030`.

## Dữ liệu & riêng tư

- Server chỉ nghe `127.0.0.1` (máy khác không truy cập được).
- Tiến độ, thẻ, bài viết, chat: `data/learner.db`. **Cài đặt → Sao lưu** để tải file `.db`; khôi phục sẽ tự giữ bản cũ trong `data/backups/`.
- Nội dung chỉ gửi tới model AI bạn chọn. Nút 🎤 dùng dịch vụ nhận giọng nói của trình duyệt (Chrome gửi âm thanh tới Google).
- Audio chính thức của sách: mở tab **Audio & Mở rộng** để lấy link `dkefe.com/en/audio/` (cần tài khoản DK, xem `0.Cách sử dụng Audio của sách.png`). Sau khi tải file về `~/Documents/study-english/Books/Audio/<mã-sách>/`, bấm **Quét lại** để nghe ngay trong app.

## Bảo trì

```bash
python3 tools/build_library.py               # dựng lại thư viện (resumable; OCR ~15 phút)
python3 tools/build_library.py --stage index # chỉ dựng lại chỉ mục tìm kiếm
python3 tools/import_audio.py --src /path/to/e4e_audio # sắp xếp audio DK (APFS clonefile)
python3 tools/precompile.py --all --workers 4 --delay 0.15 --retries 3 # biên dịch trọn 1.387 bài (resumable)
python3 tools/precompile.py --track grammar    # biên dịch một phần theo track (--level / --book / --roadmap / --units)
python3 tools/precompile.py --status           # xem tỷ lệ cache 1:1 theo đủ 21 cuốn
python3 tools/qa_site.py                     # kiểm thử lượng hóa toàn bộ tính năng F1–F13
python3 -m unittest discover -s tests -v     # 39 unit test + node --check JS minified
python3 tools/eval_ai.py --ping              # model nào đang trả lời
```
Biến môi trường: `PORT`, `BOOKS_DIR` (mặc định `~/Documents/study-english/Books`), `AUDIO_DIR` (mặc định `<BOOKS_DIR>/Audio`), `OLLAMA_HOST`, `COACH_LEARNER_DB`, `PRECOMPILE_AUTO` (`0` để tắt auto-prefetch nền).

Tối ưu & kiểm định: CSS tách `styles-core.css` (minify + inline) & `styles-views.css` (lazy-load), route dynamic `import()`, gzip mtime-cache, manifest **ARD v0.9** (`/.well-known/ard.json` & `/.well-known/ai-catalog.json`). Kiểm thử lượng hóa `qa_site.py` (`F1`–`F13`): **`100.0/100`** (`63/63` checks với `gemma4:31b-cloud`).

## Cấu trúc

```
server.py                 HTTP server (stdlib) + API + precompile all/partial scopes + ARD v0.9
coach/library.py          đọc library.db, pages_text(), atomic JPEG, map audio đủ 18/18 sách
coach/learner.py          hồ sơ, thang thành thạo, SM-2, Roadmap v2, WAL busy_timeout=30s
coach/diagnostic.py       phỏng vấn /grill-me, CAT A1–B2, 4 clip DK thật, chấm CEFR
coach/interactive.py      prompt compact JSON 21 sách, multi-page chunk/merge & offline fallback
coach/compiler.py         compile_unit_full() tự bisect khi cắt cụt + PrecompileManager telemetry
coach/ai.py               client Ollama/OpenAI-compat, Vision num_ctx=24576, <untrusted>, JSON
coach/offline.py          fallback offline 100% từ sách gốc (brief, 3-hint quiz, ESL check)
web/styles-core.css       CSS lõi (inline vào index.html)
web/styles-views.css      CSS màn hình phụ (lazy-load theo route, .precompile-bar, .flip-num)
web/js/interactive_lab.js 5 Concept Lab animation + 6 dạng bài tập 1:1 trực tiếp + badge trang
web/js/diagnostic.js      luồng phỏng vấn AI + xếp lớp thích ứng + hồ sơ CEFR SVG
web/js/today.js           màn hình Hôm nay (tách riêng cho tải nhanh)
web/js/icons.js           bộ icon SVG nét đơn 1.75px & minh họa hình học (0 emoji)
web/                      giao diện studio (Workbench, precompile bar, Audio UK/US A–B loop, ⌘K)
tools/                    build_library.py, import_audio.py, precompile.py, qa_site.py, eval_ai.py
DESIGN.md                 token thiết kế (primer-design-md)
docs/adr-001-…            quyết định kiến trúc (Proposed)
.primer/                  đặc tả + nhật ký của skill primer-craft
```

## Hạn chế đã biết

- Chưa xác định được trang đáp án riêng cho từng bài của bộ Junior, Vocabulary Builder, Phrasal Verbs (app mở đầu mục Answers kèm ghi chú).
- Văn bản OCR có thể sai vài chữ; AI được báo trước điều này.
- Model local trên CPU Intel chậm; nên dùng model `:cloud` khi có mạng.

Xây dựng theo quy trình skill **primer-craft** (`/primer`): plan → spec (OpenSpec) → DESIGN.md → build → verify (check-design, spec validate --strict, Lighthouse, playtest) → archive.

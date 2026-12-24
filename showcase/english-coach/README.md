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

1. **Lần đầu** trả lời 4 câu hỏi (có bài kiểm tra xếp lớp 12 câu nếu chưa chắc trình độ).
2. **Hôm nay** — kế hoạch vừa đủ số phút của bạn: ôn thẻ đến hạn → vá lỗ hổng → bài mới → viết.
3. **Trong mỗi bài**: đọc trang sách gốc (có tab *Bài tập tương ứng* và *Đáp án*) → xem **Chu trình 5 nhịp Khan SVG** → bấm **Tạo tóm tắt** → **Tạo bài luyện**. Sai lần đầu sẽ có **3 tầng gợi ý Socratic** (`H`), hoàn tác (`Ctrl+Z`), xếp lại (`R`), và phím `[` / `]` chuyển bài. Câu sai tự vào thẻ ôn.
4. **Ôn tập** — thẻ SM-2: phím Space lật thẻ, 1–4 để chấm (kèm âm thanh WebAudio nhẹ, mặc định tắt).
5. **Gia sư AI** — hỏi đáp, *nhập vai* hội thoại theo bài (có 🎤 nói, 🔊 nghe và nút **⏹ Dừng** `AbortController`), *sửa câu*.
6. **Luyện viết** — tự lưu nháp trên máy; Coach chấm (hoặc kiểm tra lỗi ESL cơ bản offline mà không làm sai lệch thống kê), chỉ từng lỗi và gợi ý bài cần ôn.
7. **Tìm nhanh (`⌘K` / `Ctrl+K`)** — hộp thoại native `<dialog>` nhảy nhanh tới cả 8 màn hình hoặc tìm toàn văn 1.387 bài / 5.136 trang. Trên di động (`<= 760px`), thanh tiện ích phía trên mở đủ Tìm nhanh, Luyện viết, Tiến độ và Sáng/Tối.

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
- Audio chính thức của sách: nút **🎧 Audio sách** → dkefe.com (cần tài khoản DK, xem `../0.Cách sử dụng Audio của sách.png`).

## Bảo trì

```bash
python3 tools/build_library.py               # dựng lại thư viện (resumable; OCR ~15 phút)
python3 tools/build_library.py --stage index # chỉ dựng lại chỉ mục tìm kiếm
python3 -m unittest discover -s tests -v     # unit test + kiểm tra 21 PDF & render JPEG
python3 tools/eval_ai.py --ping              # model nào đang trả lời
```
Biến môi trường: `PORT`, `BOOKS_DIR` (mặc định `~/Documents/study-english/Books`), `OLLAMA_HOST`, `COACH_LEARNER_DB`.

## Cấu trúc

```
server.py            HTTP server (stdlib) + API + offline fallbacks
coach/library.py     đọc library.db, resolve_books_dir(), render PDF, tìm kiếm
coach/learner.py     hồ sơ, thang thành thạo, SM-2, lộ trình, kế hoạch hôm nay
coach/ai.py          client Ollama/OpenAI-compat, prompt 3-tier hints, <untrusted>, JSON
coach/offline.py     fallback offline 100% từ sách gốc (brief, 3-hint quiz, ESL check)
web/                 giao diện (ES modules, SVG 5 nhịp + biểu đồ 14 ngày, WebAudio/Juice, ⌘K)
tools/               build_library.py, eval_ai.py
DESIGN.md            token thiết kế (primer-design-md)
docs/adr-001-…       quyết định kiến trúc (Proposed)
.primer/             đặc tả + nhật ký của skill primer-craft
```

## Hạn chế đã biết

- Chưa xác định được trang đáp án riêng cho từng bài của bộ Junior, Vocabulary Builder, Phrasal Verbs (app mở đầu mục Answers kèm ghi chú).
- Văn bản OCR có thể sai vài chữ; AI được báo trước điều này.
- Model local trên CPU Intel chậm; nên dùng model `:cloud` khi có mạng.

Xây dựng theo quy trình skill **primer-craft** (`/primer`): plan → spec (OpenSpec) → DESIGN.md → build → verify (check-design, spec validate --strict, Lighthouse, playtest) → archive.

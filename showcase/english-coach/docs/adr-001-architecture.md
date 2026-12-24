# ADR-001 — Kiến trúc English Coach

- **Status:** Proposed (chờ người học duyệt)
- **Updated:** 2026-12-24 (moved into `showcase/english-coach/`, PDFs stay in `~/Documents/study-english/Books`)
- **Lineage:** A (2D) — ngôn ngữ học không cần 3D; sân khấu chính là trang sách gốc.

## Bối cảnh
Một người học, một máy Mac Intel (i9, 64 GB, Ollama chạy CPU). 21 PDF English for Everyone (1,9 GB, 5.136 trang). Yêu cầu: web local đơn giản, AI Ollama local/cloud, cá nhân hóa, $0/tháng.

## Các phương án đã so sánh
| Phương án | Ưu | Nhược | Kết luận |
|---|---|---|---|
| 1. HTML một file + gọi thẳng Ollama | Không cần server | Không render được PDF 1,9 GB, không tìm toàn văn 5k trang | Loại |
| 2. Server Python thuần (stdlib) + PyMuPDF + SQLite FTS5 + ES modules | Không cần cài thêm, render trang theo yêu cầu, tìm kiếm nhanh | Phải chạy 1 tiến trình local | **Chọn** |
| 3. Vite + React + Node | Hệ sinh thái lớn | npm install, bước build, quá nặng cho 1 người | Loại (xem lại nếu > 15 màn hình) |

Kiểm tra thiên vị: nếu quen thuộc như nhau, phương án 2 vẫn thắng vì máy đã có sẵn Python + PyMuPDF + tesseract.

## Quyết định
- Server chỉ lắng nghe `127.0.0.1`, kiểm tra Host/Origin (chống DNS rebinding), CSP `default-src 'self'`.
- `library.db` dựng lại được (OCR + chữ gốc + FTS5); `learner.db` là dữ liệu cá nhân, có sao lưu/khôi phục. Cả hai được `.gitignore` để không commit vào Git.
- `resolve_books_dir(app_dir)` tự trỏ mặc định tới `~/Documents/study-english/Books` (ghi đè bằng `BOOKS_DIR`) để tách mã nguồn khỏi kho PDF 1,9 GB.
- Lõi thuần (`coach/learner.py`, `coach/ai.py`, `coach/offline.py`) tách khỏi giao diện, có unit test.
- AI: Ollama (`gemma4:31b-cloud` mặc định, `gemma4:e4b` offline) hoặc OpenAI-compatible, kèm `AbortController` Stop. Khi Ollama tắt và chưa có cache, `coach/offline.py` tự sinh tóm tắt, bài luyện **3 tầng gợi ý Socratic**, và kiểm tra viết cơ bản 100% từ sách gốc.
- Phản hồi học tập & UI: **Zero-Emoji UI Chrome** (1 bộ icon SVG nét đơn `1.75px` `currentColor` + minh họa hình học), **3-tab Coach Workbench** (`Tóm tắt | Luyện tập | Audio & Mở rộng`), SVG 5 nhịp Khan, biểu đồ 14 ngày SVG, `Cmd+K` native `<dialog>`, WebAudio tắt mặc định + Juice tuân thủ `prefers-reduced-motion`, thanh tiện ích di động đủ 8 trang.
- Audio gốc của sách: tự quét `~/Documents/study-english/Books/Audio/<book_id>/` (hoặc `AUDIO_DIR`) cho các file `MP3/M4A/WAV/OGG` do người dùng tải từ `dkefe.com/en/audio/`, phục vụ qua `/api/audio/<book_id>/<file>` có đầy đủ **HTTP `Range` (`206 Partial Content`)**, chống path traversal, kèm trình phát tua `±5s`, tốc độ `0.75×–1.25×` và **lặp A–B shadowing**.

## Trình kích hoạt nâng cấp ($0 → trả phí)
- Cần đồng bộ nhiều thiết bị cho ≥ 2 người học → cân nhắc Cloudflare Workers + D1 (miễn phí).
- Số màn hình > 15 hoặc cần app di động → cân nhắc Vite + PWA, Tauri v2 cho desktop.
- Model cloud bị giới hạn/ tính phí → chuyển `model_content` sang local và tạo sẵn nội dung bằng batch ban đêm.

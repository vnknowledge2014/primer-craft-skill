# Proposal: xay-dung-trang-web-hoc-tieng-anh-local-don-gian

## Why
Người học có 21 PDF English for Everyone (5.136 trang) nhưng học PDF thuần thì thiếu lộ trình, thiếu luyện tập có phản hồi và thiếu nhắc ôn. Cần một web app chạy trên máy, dùng AI (Ollama local/cloud) để cá nhân hóa việc học mà không tốn phí máy chủ.

## What Changes
- Dựng thư viện có cấu trúc từ PDF: 1.387 bài, chữ gốc + OCR, tìm kiếm toàn văn, ghép giáo trình ↔ bài tập ↔ đáp án ↔ ngữ pháp.
- Web app local: hồ sơ + kiểm tra xếp lớp, lộ trình, kế hoạch hôm nay, xem trang sách, luyện tập có gợi ý 3 bậc, thẻ ôn SM-2, gia sư AI, luyện viết, tiến độ.
- Gia sư AI qua Ollama (mặc định `gemma4:31b-cloud`, offline `gemma4:e4b`), có lớp chống prompt-injection và chế độ offline.

## Capabilities
### New Capabilities
- `local-ai-tutor`
- `learning-lab`
### Modified Capabilities
- None

## Impact
- $0/tháng: chỉ chạy trên 127.0.0.1, không máy chủ trả phí, dữ liệu người học nằm trong `data/learner.db`.
- Kiểm chứng bằng `primer spec validate --strict`, `primer spec verify`, unit test và kiểm thử trình duyệt.

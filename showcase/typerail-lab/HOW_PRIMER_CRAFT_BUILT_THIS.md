# Cách bộ skill `primer-craft` v2.0 biến 2 cuốn sách (2.223 trang) thành TypeRail Lab

Tài liệu này ghi lại **chi tiết từng bước** cách bộ 9 skill `primer-craft` v2.0 (`~/.config/_skills_/primer-*`) được điều phối để tạo ra [TypeRail Lab](file:///Users/mike/.gemini/antigravity/scratch/primer-craft/showcase/typerail-lab/index.html) từ 2 cuốn sách:
1. **Sách 1 (B1):** *Functional Programming Made Easier: A Step-by-Step Guide* — Charles Scalfani (`1.926` trang, PureScript từ Part I–IV, Chương 1–30).
2. **Sách 2 (B2):** *Domain Modeling Made Functional* — Scott Wlaschin (`297` trang, DDD + FP từ Part I–III, Chương 1–13, chuyển thể từ F# sang PureScript chuẩn).

---

## 1. Tại sao không "đọc hết 2 cuốn sách rồi nhồi vào 1 prompt"? (Tiết kiệm token)

| Bước tối ưu | Kỹ thuật | Token thực tế |
|---|---|---|
| Trích mục lục sách 1 | Dùng `PyPDF2` lọc đúng cây Part/Chapter thay vì nạp 1.926 trang PDF vào context | `~400 tokens` (thay vì `> 500.000`) |
| Định tuyến skill thông minh | `primer-craft` chỉ nạp **1–2 skill/bước** theo nhu cầu, **không** nạp cả 9 skill cùng lúc | Giảm ~75% overhead |
| Hệ thống thiết kế cô đọng | `DESIGN.md` 9 mục (`2.275` ký tự) thay vì dán dump `awesome-design-md` 25–44 KB | **`~569 tokens`** |
| Bộ nhớ bền qua các pass | `.primer/journal.json` chỉ giữ 3 pass gần nhất; `primer_loop.py brief` tóm tắt toàn bộ dự án | **`~276 tokens`** |

---

## 2. Bản đồ ánh xạ 2 cuốn sách -> Lộ trình Novice → Master (6 bài)

| Bài | Cấp độ | Kiến thức cốt lõi từ B1 (PureScript) | Kiến thức cốt lõi từ B2 (Functional DDD) | Trò chơi trực quan tương tác |
|---|---|---|---|---|
| **01** Pure Pipe & Currying | Novice | C1–5: Hàm thuần, không biến ngầm, currying, kiểu tĩnh | C4, C8: Hàm toàn phần (`Maybe`), pipe ghép hàm | Đổi `"120"` / `"0"` / `"-50"` / `"abc"` giữa `Pure (Maybe)` và `Impure (Crash)` |
| **02** Types as Walls | Beginner | C3, C8–9: ADT, Product (AND) × Sum (OR) | C4–6: `newtype` ID, `CustomerEmail`, `NonEmptyArray` | Bật từng "bức tường kiểu", thấy **6 trạng thái phi pháp → 0** và số unit test **14 → 2** |
| **03** Railroad & Monads | Intermediate | C12–19: `Functor`, `Applicative` (`ado`/`<*>`), `Monad` (`do`/`>>=`) | C7, C10: Railroad 2 làn, `lmap`, `traverse` | Tiêm 2 lỗi cùng lúc để so sánh **Either (báo 1/2, che lỗi sau)** vs **Applicative V (báo 2/2)** |
| **04** Onion & Pure Sandwich | Advanced | C22–25: `Effect`, `Aff`, giải mã JSON `Argonaut` | C1–3, C11–12: Bounded Context, Onion, DTO, rìa lưu trữ | Chặn JSON xấu tại cổng DTO; so sánh Bánh kẹp thuần (`0 mock`) vs trộn I/O (`4 mock`) |
| **05** Evolve With Compiler | Master | C26–30: HTTPure edge, Halogen typed actions | C13: Tiến hóa thiết kế dẫn đường bởi compiler | Bật yêu cầu mới (`+Shipping`, `+VIP`, `+Promo`, `+Hours`), thấy compiler chỉ đúng chỗ cần sửa (`0 lỗi im lặng`) |
| **06** Architect's Bench | Play Arena | Tổng hợp C1–28 | Tổng hợp C4–13 | **Đường cong 4 màn Nintendo**, đồng hồ đo trực tiếp, **Undo (`Ctrl+Z`)**, **Gợi ý 3 tầng**, **1–3★** |

---

## 3. Vai trò cụ thể của từng skill trong bộ `primer-craft` v2.0

### Stage 1 — `primer-craft` + `primer-architect` (Chọn kiến trúc không thiên vị)
- Chạy `primer_loop.py init . --topic "TypeRail Lab..." --effort arcade` tạo `.primer/journal.json` (giới hạn 8 pass, tự kích hoạt `rethink` nếu 2 pass fail liên tiếp).
- Dùng `lineage-decision-matrix.md` chọn **Lineage A (2D Editorial SVG)** thay vì 3D Three.js → **cố ý bỏ qua `primer-sim-3d`** vì PureScript/DDD là khái niệm trừu tượng (type system, pipeline, bounding box), không phải máy cơ khí 3D. Kết quả: bundle chỉ **`34.0 kB` gzip**, LCP **`1.1 s`**.
- Viết [adr-001-architecture.md](file:///Users/mike/.gemini/antigravity/scratch/primer-craft/showcase/typerail-lab/docs/adr-001-architecture.md) (`Status: Proposed`), so sánh 3 stack và tách riêng lõi tính toán thuần vào [fpDddModel.js](file:///Users/mike/.gemini/antigravity/scratch/primer-craft/showcase/typerail-lab/src/model/fpDddModel.js) (**0 import DOM**).

### Stage 2 — `primer-design-md` + `primer-taste` (Khóa thẩm mỹ trong ~569 tokens)
- Chọn archetype **Archival Research Lab / Systems Clarity** (giấy drafting sáng `#f8f7f3`, blueprint tối `#0d1320`, cobalt `#0f4c81`, ray xanh `#136844`, ray đỏ `#b3261e`).
- Viết [DESIGN.md](file:///Users/mike/.gemini/antigravity/scratch/primer-craft/showcase/typerail-lab/DESIGN.md) đúng 9 mục, `2.275` ký tự (`~569` tokens).
- Chạy `check_design_md.py DESIGN.md` → **PASS**, cả 2 palette đạt WCAG `>= 4.5:1`.

### Stage 3 — `primer-diagrams` (Vẽ 7+ SVG chuẩn lưới 4px)
- Mỗi SVG trong [diagrams2d.js](file:///Users/mike/.gemini/antigravity/scratch/primer-craft/showcase/typerail-lab/src/views/diagrams2d.js) tuân thủ hợp đồng truy cập (`role="img"`, `aria-labelledby`, `<title>` đứng đầu), đường nối vuông góc bo góc (0 đường chéo), tối đa 9 node, 1–2 màu nhấn.
- Công cụ `verify_primer_svg.py` **tự động bắt được 3 lỗi thật trước khi mở trình duyệt**: ký tự `<*>` chưa escape làm hỏng XML ở Railroad, `<rect>` lồng trong cùng `<g data-node>` ở ADT, và vòng lồng nhau ở Onion. Sau khi sửa → **9/9 SVG PASS, 0 lỗi**.

### Stage 4 — `primer-copy-ste` (Ngôn ngữ dễ hiểu ASD-STE100, không văn sáo)
- Toàn bộ nội dung song ngữ EN/VI nằm trong [lessons.json](file:///Users/mike/.gemini/antigravity/scratch/primer-craft/showcase/typerail-lab/src/content/lessons.json).
- Quy tắc cứng: câu thao tác `<= 20` từ (mệnh lệnh chủ động), câu giải thích `<= 25` từ, cảnh báo đặt **trước** thao tác nguy hiểm, **0 từ sáo** (tránh cả `paradigm`, `powerful`, `robust`, `leverage`, `unlock`).
- Chạy `lint_ste_copy.py src/content/lessons.json` → **144 chuỗi kiểm tra, 0 lỗi, 0 cảnh báo**.

### Stage 5 — `primer-play` (Học mà chơi, chơi mà học)
- Thiết kế **Bài 06 — Architect's Bench** theo đường cong 4 cấp Nintendo:
  1. *Introduce* (1 nút sửa lỗi chia 0 → `Maybe`)
  2. *Develop* (3 tường kiểu ADT → `0` trạng thái phi pháp)
  3. *Twist* (kết hợp `Applicative V` + `lmap` gom 2 lỗi cùng lúc)
  4. *Mastery* (`Argonaut DTO` + `Pure Aff Sandwich` + `VIP Sum Type`)
- Hàm thuần `applyAction(state, action)` sinh bản chụp **Undo (`Ctrl+Z`)** chính xác từng bước; **Gợi ý 3 tầng** (Triệu chứng → Nguyên nhân → Cách sửa); chấm **1–3★** theo độ gọn; lưu tiến độ có phiên bản (`schemaVersion: 2`, tự nâng cấp từ `v1`).
- [juice.js](file:///Users/mike/.gemini/antigravity/scratch/primer-craft/showcase/typerail-lab/src/play/juice.js) (hiệu ứng trauma-squared tất định bằng sóng sin, tắt được & tôn trọng `prefers-reduced-motion`) + [synthAudio.js](file:///Users/mike/.gemini/antigravity/scratch/primer-craft/showcase/typerail-lab/src/audio/synthAudio.js) (mặc định tắt tiếng, tạo `AudioContext` chỉ khi bấm).

### Stage 6 — `primer-verify` (Đo → Sửa → Đo lại)
- **Unit test lõi thuần:** tất cả assertion PASS.
- **Lighthouse v13.9.1 (mobile, median 3 lần):** **`Perf 100 / A11y 100 / BP 100 / SEO 100`**, `LCP 1.1s`, `CLS 0`, `TBT 44ms`. Sửa `public/llms.txt` thành link Markdown nâng **`Agentic Browsing` từ `50 → 75`**.
- **Chơi thử trình duyệt thực (`1440×900` & `390×844`):** 0 lỗi console; bắt được và sửa gọn 5 lỗi polish (pill tràn khung mobile, thanh Analyzer co gọn vừa màn 390px, tiêu đề bài 04/05 không cắt chữ, khớp câu hướng dẫn Bài 04 `Pure Core`, trạng thái `Skipped` ở `priceOrder` Bài 03).
- Chốt 5 cổng bằng `primer_loop.py finish` (`play`, `replay`, `presentation`, `challenge`, `health`). Chi tiết xem [VERIFICATION_REPORT.md](file:///Users/mike/.gemini/antigravity/scratch/primer-craft/showcase/typerail-lab/VERIFICATION_REPORT.md).

---

## 4. Cách lặp lại công thức này cho bất kỳ cuốn sách/chủ đề nào

1. Dùng Python trích **mục lục** sách (không nạp cả PDF vào context).
2. Chạy `primer-craft` (`primer_loop.py init`) → `primer-architect` (chọn `2D`, `3D`, hay `Hybrid` + viết ADR).
3. Viết `DESIGN.md <= 2.400` ký tự → chạy `check_design_md.py`.
4. Chuyển mỗi chương cốt lõi thành **1 mô hình thuần có thể phá & sửa**, vẽ SVG (`verify_primer_svg.py`), viết copy STE (`lint_ste_copy.py`), và thêm **4 màn chơi Nintendo** (`primer-play`).
5. Đo Lighthouse median-of-3 + chơi thử trình duyệt (`before -> input -> after`), sửa lỗi thật, rồi chạy `primer_loop.py finish`.

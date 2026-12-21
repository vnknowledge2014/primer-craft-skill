# The TypeRail Book — PureScript, FP & Functional DDD (Trọn bộ 19 Chương — VI)

> Tổng hợp hoàn chỉnh từ *Functional Programming Made Easier* (Charles Scalfani, C1–30) và *Domain Modeling Made Functional* (Scott Wlaschin, C1–13). Xuất tự động bởi `primer-craft` v2.0 Single-Source Compiler.

## Mục lục 4 Phần (19/19 Chương LIVE)

### Phần I · Nền móng — Ngôn ngữ miền, hàm thuần, currying & đệ quy đuôi
- **Ch 01:** Event Storming & Ngôn ngữ (B2 C1–2) — Mô hình hóa sự kiện quá khứ và tách ngôn ngữ từng ngữ cảnh trước khi thiết kế bảng.
- **Ch 02:** Hàm thuần, Memo & Maybe (B1 C1–2 · B2 C8) — Thay biến toàn cục và hàm dễ sập bằng hàm thuần toàn phần.
- **Ch 03:** Currying, Pipe & Đệ quy (B1 C2–5) — Thay vòng lặp biến đổi bằng khớp mẫu và đệ quy đuôi O(1).
- **Ch 04:** Đấu trường Tính giá Thuần (B1 C1–5 · B2 C1–2, 8) — Vượt qua 4 bài kiểm tra tăng dần vận dụng toàn bộ Phần I.

### Phần II · Kiểu là Luật — Kiểu đại số, smart constructor & typeclass
- **Ch 05:** Kiểu dữ liệu là tường (B1 C3, 8–9 · B2 C4–6) — Kết hợp bản ghi AND và kiểu tổng OR để khóa 6 trạng thái phi pháp.
- **Ch 06:** Smart Constructor & Aggregate (B1 C3, 6–7 · B2 C5–6) — Bảo vệ Value Object, định danh Entity và quy tắc gốc Aggregate.
- **Ch 07:** Máy trạng thái bằng Kiểu (B2 C6–7) — Mô hình hóa các bước chuyển giỏ hàng hợp lệ trực tiếp bằng kiểu tổng.
- **Ch 08:** Typeclass, Semigroup & Fold (B1 C6–11) — Ghép dữ liệu an toàn theo định luật, phần tử đơn vị Monoid và Fold.

### Phần III · Đường ray Lỗi — Functor, Applicative, Monad & Transformers
- **Ch 09:** Dây chuyền & DI bằng Hàm (B2 C7, 9) — Tiêm phụ thuộc bằng kỹ thuật áp dụng từng phần.
- **Ch 10:** Functor & Bifunctor (lmap) (B1 C12–15 · B2 C10) — Nâng hàm thuần bằng map và đồng nhất kênh lỗi bằng lmap.
- **Ch 11:** Đường ray & Monad (B1 C12–19 · B2 C7, 10) — So sánh Either dừng sớm với Applicative V gom đủ lỗi.
- **Ch 12:** Monad Transformers (B1 C18–21) — Xếp tầng ReaderT và ExceptT trên Aff rõ ràng bằng lift.
- **Ch 13:** Dây chuyền PlaceOrder (B1 C12–21 · B2 C10) — Lắp hoàn chỉnh luồng đặt đơn nhiều trạm an toàn lỗi.

### Phần IV · Sản phẩm & Tiến hóa — Bản đồ ngữ cảnh, cổng DTO, Aff, HTTPure & Halogen
- **Ch 14:** Bản đồ Ngữ cảnh & ACL (B2 C3) — Chắn thay đổi lược đồ ngoài bằng Lớp Chống Ô nhiễm ACL.
- **Ch 15:** Hành, DTO & Bánh kẹp thuần (B1 C22–25 · B2 C1–3, 11–12) — Giữ giải mã JSON và Aff I/O hoàn toàn ở rìa ngoài.
- **Ch 16:** Effect, Aff, CQS & CQRS (B1 C22–23 · B2 C12) — Tách rõ Effect/Aff và chia luồng ghi sự kiện khỏi bảng đọc.
- **Ch 17:** HTTPure & Halogen Full-Stack (B1 C26–30) — Dùng chung một kiểu miền từ backend FFI tới giao diện Halogen.
- **Ch 18:** Tiến hóa cùng Compiler (B1 C26–30 · B2 C13) — Để lỗi biên dịch dẫn đường khi thay đổi nghiệp vụ.
- **Ch 19:** Bàn thực hành Kiến trúc (B1 C1–28 · B2 C4–13) — Giải 4 ca tái cấu trúc với Undo và đồng hồ trực tiếp.

## Bảng thuật ngữ thống nhất (25 khái niệm)
- **Ngữ cảnh Giới hạn:** Ranh giới phân hệ nơi mỗi thuật ngữ nghiệp vụ giữ một nghĩa và mô hình rõ ràng. *(Ẩn dụ: Giống các phòng có cửa riêng. Chữ Order là giỏ hàng ở phòng Bán và kiện hàng ở Kho.)*
- **Sự kiện Miền:** Bản ghi bất biến ở thì quá khứ xác nhận một sự việc nghiệp vụ đã xảy ra. *(Ẩn dụ: Giống hóa đơn đã in. Bạn không thể sửa ngược sự việc của ngày hôm qua.)*
- **Ngôn ngữ Chung:** Bộ từ vựng chung mà chuyên gia nghiệp vụ nói và lập trình viên viết thẳng vào kiểu code. *(Ẩn dụ: Giống một bảng kiểm chuyến bay dùng chung giữa phi công, kỹ thuật và phần mềm.)*
- **Hàm thuần:** Hàm có đầu ra chỉ phụ thuộc vào đầu vào và không gây tác dụng phụ. *(Ẩn dụ: Giống một đường ống kín. Cùng đầu vào luôn ra cùng kết quả, không rò rỉ ngầm.)*
- **Hàm toàn phần:** Hàm luôn trả về giá trị đúng kiểu cho mọi đầu vào mà không bao giờ sập. *(Ẩn dụ: Giống máy bán nước tự động biết trả lại thông báo hết hàng thay vì phát nổ.)*
- **Ghi nhớ kết quả:** Lưu đệm kết quả hàm thuần theo đầu vào để lần gọi lặp lại không phải tính lại. *(Ẩn dụ: Giống ghi đáp án bài toán ra giấy nhớ để lần sau nhìn vào lấy ngay.)*
- **Currying (tách tham số):** Biến hàm nhiều tham số thành chuỗi các hàm chỉ nhận một tham số mỗi lần. *(Ẩn dụ: Giống khóa sẵn mức nước trên máy pha cà phê để các lần sau chỉ cần bỏ hạt.)*
- **Khớp mẫu:** Kiểm tra trực tiếp hình dạng dữ liệu để trình biên dịch bắt buộc phủ đủ mọi nhánh. *(Ẩn dụ: Giống máy phân loại xu, mỗi khe chỉ nhận đúng một kích cỡ đồng xu.)*
- **Đệ quy đuôi:** Lời gọi đệ quy nằm ở bước cuối cùng giúp bộ máy tái dùng một khung ngăn xếp. *(Ẩn dụ: Giống truyền một tờ sổ cộng dồn qua hàng người thay vì chồng cao giấy nháp.)*
- **Kiểu dữ liệu Đại số:** Kết hợp kiểu tích (AND) và kiểu tổng (OR) để chặn đứng các trạng thái phi pháp. *(Ẩn dụ: Giống mảnh ghép đúc sẵn chỉ khớp đúng vị trí hợp lệ.)*
- **Hàm tạo thông minh:** Hàm tạo có kiểm tra ẩn constructor thô và trả về Maybe hoặc Either. *(Ẩn dụ: Giống quầy soát vé chỉ đóng dấu cho tấm vé hợp lệ.)*
- **Giá trị vs Thực thể:** Value Object so sánh toàn bộ trường; Entity so sánh theo ID dù trường khác thay đổi. *(Ẩn dụ: Hai tờ tiền mệnh giá giống nhau bằng nhau; hai hộ chiếu so theo mã số ID.)*
- **Gốc Tập hợp:** Cổng duy nhất kiểm soát luật nhất quán cho cả cụm đối tượng nghiệp vụ. *(Ẩn dụ: Giống thủ kho duyệt mọi thay đổi bên trong một đơn hàng.)*
- **Máy trạng thái:** Mô hình hóa mỗi giai đoạn thành một kiểu riêng để bước chuyển sai bị compiler chặn. *(Ẩn dụ: Giống cửa tàu điện chỉ mở sau khi bạn quẹt thẻ đã thanh toán.)*
- **Lớp kiểu (Typeclass):** Bản hợp đồng gồm phép toán và định luật cho nhiều kiểu dữ liệu triển khai rõ ràng. *(Ẩn dụ: Giống chuẩn ổ cắm chung cho mọi phích cắm đúng tiêu chuẩn.)*
- **Nửa nhóm & Monoid:** Semigroup ghép hai giá trị có tính kết hợp qua <>; Monoid bổ sung phần tử rỗng mempty. *(Ẩn dụ: Giống gạch Lego ghép kiểu nhóm nào cũng khớp, cộng thêm tấm nền trống.)*
- **Có thể gập (Foldable):** Gập gọn mọi tập hợp phần tử về một giá trị tổng kết duy nhất. *(Ẩn dụ: Giống cộng dồn xấp hóa đơn thành đúng một con số tổng.)*
- **Tiêm phụ thuộc bằng Hàm:** Truyền sẵn hàm phụ trợ ở đầu để luồng nghiệp vụ chỉ còn nhận một đầu vào. *(Ẩn dụ: Giống gắn sẵn đồ nghề lên bàn trước khi băng chuyền chạy.)*
- **Functor & Bifunctor:** Functor biến đổi kênh giá trị; Bifunctor biến đổi riêng cả kênh lỗi lẫn kênh giá trị. *(Ẩn dụ: Giống chỉnh món hàng bên trong hộp mà không làm vỡ nhãn hộp bên ngoài.)*
- **Đường ray hai làn:** Cho dữ liệu hợp lệ đi ray trên và lỗi rẽ gọn xuống ray dưới. *(Ẩn dụ: Giống hai đường ray song song, ghi ray rẽ tàu hỏng về xưởng mà không trật bánh.)*
- **Bộ biến đổi Monad:** Xếp tầng cấu hình (ReaderT), lỗi (ExceptT) và Aff thành một luồng phẳng dễ đọc. *(Ẩn dụ: Giống các tầng khay lọc xếp gọn thay vì lồng hàng loạt khung if/else.)*
- **Lớp Chống Ô nhiễm (ACL):** Bộ chuyển đổi ở rìa dịch vụ dịch dữ liệu cũ sang kiểu miền sạch sẽ. *(Ẩn dụ: Giống cục chuyển ổ cắm bảo vệ laptop khỏi nguồn điện nước ngoài.)*
- **Bánh kẹp thuần:** Đọc dữ liệu bằng Aff ở trên, tính toán thuần ở giữa và ghi bằng Aff ở dưới. *(Ẩn dụ: Giống hai lát bánh mì bảo vệ phần nhân thuần khiết ở giữa.)*
- **CQS, CQRS & Aff:** Tách lệnh ghi sự kiện khỏi bảng đọc và chạy tác vụ bất đồng bộ an toàn bằng Aff. *(Ẩn dụ: Giống quầy nhận đơn bếp riêng và màn hình hiển thị số món riêng.)*
- **Dùng chung Kiểu Full-Stack:** Dùng chung một module kiểu miền PureScript giữa backend HTTPure và frontend Halogen. *(Ẩn dụ: Giống một bản vẽ kỹ thuật dùng chung cho cả xưởng chế tạo lẫn đội lắp ráp.)*

---

## Chương 01: Event Storming & Ngôn ngữ Chung
*Nhập môn · Act I · Sách 2: Chương 1–2 (Nhập môn DDD, Event Storming, Ngữ cảnh Giới hạn) · Deep-link: `#ch01`*

> **Ẩn dụ vật lý:** Hãy hình dung các phòng có cửa tách biệt. Chữ Order là giỏ hàng ở Bán hàng và là kiện hàng ở Giao vận.

### Vì sao bắt đầu bằng sự kiện thay vì bảng SQL?
Thiết kế theo cơ sở dữ liệu sớm sẽ trộn Bán hàng, Giao vận và Hóa đơn vào một bảng khổng lồ. Các đội dễ tranh cãi về cột mơ hồ.

### Ba khái niệm chung cho cả đội
Event Storming biến mỗi Lệnh (Command) thành các Sự kiện Miền (thì quá khứ) trong một Ngữ cảnh Giới hạn. Kiểu PureScript phản ánh đúng những từ đó.

### Trước: Bảng SQL trộn 3 ngữ cảnh
```purescript
-- Anti-pattern: Database-Driven Design (18 coupled columns)
CREATE TABLE orders (
  id INT, email TEXT, is_verified INT,
  weight_kg FLOAT, shipping_label TEXT, -- Shipping mixed in!
  invoice_pdf BLOB, paid_flag INT,      -- Billing mixed in!
  status TEXT                           -- Ambiguous jargon!
);
-- Result: 3 jargon collisions, 18 coupled columns
```

### Sau: Event Storming + Ngữ cảnh riêng
```purescript
-- Dialect: Order-Taking Context (Book 2 Ch 1-2)
data OrderTakingCommand = PlaceOrder UnvalidatedOrder
data OrderTakingEvent
  = OrderPlaced ValidatedOrder
  | OrderAcknowledged OrderId Email
  | BillableOrderPlaced OrderId AmountToBill
```

### Kiểm tra nhanh 30 giây
Tên nào sau đây là một Sự kiện Miền (Domain Event) đúng chuẩn?
- [ ] UpdateOrderTable
- **[✓]** OrderPlaced
- [ ] OrderStatusFlag
> *Sự kiện Miền luôn viết ở thì quá khứ để ghi nhận một sự việc nghiệp vụ đã xảy ra.*

---

## Chương 02: Hàm thuần, Memoization & Maybe
*Nhập môn · Act I · Sách 1: Chương 1–2 (Hàm thuần, Memoization) · Sách 2: Chương 8 (Hàm toàn phần) · Deep-link: `#ch02`*

> **Ẩn dụ vật lý:** Giống một đường ống kín. Nước chảy vào luôn cho đầu ra đoán trước được, không rò rỉ biến ngầm.

### Vì sao kỷ luật lại tạo ra tự do?
Biến toàn cục ngầm làm hỏng việc kiểm thử và lưu đệm. Hàm thuần chỉ đọc tham số và chỉ trả về giá trị.

### Ghi nhớ kết quả và đầu ra toàn phần
Gọi hàm thuần hai lần với 120, máy có thể tái dùng kết quả đệm an toàn. Kiểu Maybe biến lỗi chia 0 thành Nothing.

### Trước: Hàm Impure crash khi 0
```purescript
-- Impure / partial JS-style logic (breaks memoization!)
var globalTax = 0.10 // hidden input
var auditLog = []          // hidden mutation
function priceItem(raw) {
  let n = parseFloat(raw)  // NaN on "0"
  if (n === 0) throw Error("Divide by zero")
  auditLog.push(n)         // side effect on call 2x
  return n * (1 + globalTax)
}
// Output: Runtime Crash (÷ 0)
```

### Sau: Hàm thuần Maybe + Memo hit
```purescript
-- Curried partial application (B1 Ch 2 + B2 Ch 8)
applyTax :: Number -> Number -> Number
applyTax rate price = price * (1.0 + rate)
addVat = applyTax 0.10  -- locked rate: 10%

-- Total function + safe memoization (Cache Hit (0 ms))
safeUnit :: Number -> Maybe Number
safeUnit n = if n > 0.0 then Just (addVat n) else Nothing
-- Call 2x with "120": Just 132.00 USD
```

### Kiểm tra nhanh 30 giây
Khi nào ta có thể bật memoization (ghi nhớ kết quả) an toàn?
- [ ] Khi hàm ghi thêm vào biến log toàn cục
- **[✓]** Khi hàm thuần khiết và không có tác dụng phụ
- [ ] Khi hàm ném lỗi lúc gặp số 0
> *Chỉ hàm thuần mới đảm bảo cùng một đầu vào luôn trả cùng một đầu ra mọi lúc.*

---

## Chương 03: Currying, Pipe & Đệ quy Đuôi
*Nhập môn · Act I · Sách 1: Chương 1.2.2, Chương 2–5 (Ghép hàm, Currying, Khớp mẫu, List) · Deep-link: `#ch03`*

> **Ẩn dụ vật lý:** Giống truyền một tờ sổ cộng dồn qua hàng người. Mỗi người cộng thêm số của mình rồi chuyển tiếp.

### Không biến đột biến, không vòng lặp kiểu cũ
PureScript không dùng bộ đếm i++ đột biến. Thay vào đó, ta khớp mẫu List là rỗng (Nil) hoặc đầu-đuôi (Cons x xs).

### Vì sao đệ quy đuôi luôn gọn nhẹ?
Khi lời gọi đệ quy là biểu thức cuối cùng, trình biên dịch tối ưu nó thành vòng lặp phẳng tốn bộ nhớ O(1).

### Trước: Vòng lặp biến đổi
```purescript
-- Imperative loop (mutates i and total in place!)
let total = 0;
for (let i = 0; i < items.length; i++) {
  total += items[i]; // mutation #3 (i=2, total=30)
}
// Harder to reason about shared state or parallelize.
```

### Sau: Đệ quy đuôi O(1)
```purescript
-- Tail-recursive List sum (B1 Ch 1.2.2 + Ch 3.2.4, 0 mutations)
sumPrices :: List Int -> Int
sumPrices = go 0
  where
  go acc Nil         = acc              <-- MATCHED! (60)
  go acc (Cons x xs) = go (acc + x) xs  

-- Forward composition (>>>): readable left-to-right
formatTotal = sumPrices >>> addTax >>> showUsd
```

### Kiểm tra nhanh 30 giây
Mẫu nào kết thúc đệ quy an toàn trên List?
- [ ] i++ < arr.length
- **[✓]** Nil -> acc
- [ ] throw EmptyError
> *Khớp mẫu Nil trả về tổng đã cộng dồn và đảm bảo hàm dừng sạch sẽ.*

---

## Chương 04: Đấu trường Tính giá Thuần
*Boss Phần I · Act I · Tổng hợp Phần I: Sách 1 C1–5 + Sách 2 C1–2, 8 · Deep-link: `#ch04`*

> **Ẩn dụ vật lý:** Giống bảng kiểm 4 bước trước khi cất cánh sang Phần II về hệ thống kiểu.

### Chơi để kiểm chứng làm chủ Phần I
Mỗi ca bắt đầu ở trạng thái lỗi. Dùng Undo (Ctrl+Z) hoặc Gợi ý 1–3 bất kỳ lúc nào để đạt 3 sao.

### Trước: Boss I lỗi
```purescript
-- dbFirst, impure, partial, forLoop
```

### Sau: Boss I 100%
```purescript
-- eventStorm, pure, total, tailRec
```

### Kiểm tra nhanh 30 giây
Tổ hợp nào giúp cả 4 đồng hồ Phần I đạt 100%?
- [ ] DB-first, Impure, Partial, for-loop
- **[✓]** Event Storming, Pure, Total + Curried, TailRec
- [ ] Event Storming, Impure, Total, for-loop
> *Phần I kết hợp sự kiện miền rõ ràng với mã thuần, toàn phần, curry và bất biến.*

---

## Chương 05: Kiểu dữ liệu là tường bảo vệ
*Cơ bản · Act II · Sách 1: Chương 3, 6–9 (ADT, Đại số trừu tượng) · Sách 2: Chương 4–6 (Kiểu, Toàn vẹn) · Deep-link: `#ch05`*

> **Ẩn dụ vật lý:** Giống mảnh ghép đúc sẵn: hình dạng khiến các trạng thái sai không thể lắp vào nhau.

### Đếm trạng thái bằng đại số
Bản ghi tích nhân số lựa chọn (AND). Kiểu tổng cộng các lựa chọn loại trừ nhau (OR).

### Ít trạng thái phi pháp, ít bài test vô nghĩa
Mỗi bức tường kiểu xóa sổ vĩnh viễn các tổ hợp sai. Số unit test cần viết giảm từ 14 xuống còn 2.

### Trước: 6 trạng thái phi pháp
```purescript
-- B1 Ch 3, 8-9 + B2 Ch 4-6: Make Illegal States Unrepresentable
type WidgetCode = String  -- WARNING: swappable with OrderId!
type OrderQty   = Int     -- WARNING: allows -5 or 0!

type CustomerEmail = { email :: String, isVerified :: Boolean, token :: Maybe String }

type ShoppingCart = { items :: Array CartItem, isPaid :: Boolean }
```

### Sau: 0 trạng thái phi pháp
```purescript
-- B1 Ch 3, 8-9 + B2 Ch 4-6: Make Illegal States Unrepresentable
newtype WidgetCode = WidgetCode String
newtype OrderQty   = OrderQty Int

data CustomerEmail
  = Unverified EmailAddress
  | Verified VerifiedEmail

data ShoppingCart
  = Empty
  | Active (NonEmptyArray CartItem)
  | Paid PaidCart
```

### Kiểm tra nhanh 30 giây
Kiểu nào chặn email đã xác thực nhưng thiếu token?
- [ ] Bản ghi có cờ boolean isVerified
- **[✓]** data Email = Unverified Raw | Verified Checked
- [ ] Chú thích bằng chuỗi
> *Sum Type ép nhánh Verified bắt buộc phải đi kèm dữ liệu đã xác thực.*

---

## Chương 06: Smart Constructor & Aggregate
*Cơ bản · Act II · Sách 1: Chương 3, 6–7 (newtype, Eq/Ord) · Sách 2: Chương 5–6 (Value Object, Entity, Aggregate) · Deep-link: `#ch06`*

> **Ẩn dụ vật lý:** Giống quầy soát vé chỉ đóng dấu cho vé hợp lệ, và một thủ kho duyệt mọi thay đổi của đơn hàng.

### Chứng minh luật nghiệp vụ đúng một lần ở cửa
Chỉ xuất tên kiểu và giấu hàm tạo thô. Mọi nơi gọi đều phải đi qua mkWidgetCode và xử lý Either.

### Phép so sánh bằng phân biệt rõ hai khái niệm
Value Object bằng nhau khi mọi trường đều khớp. Entity giữ nguyên định danh ID kể cả khi đổi địa chỉ.

### Trước: Mã G12 sai, bỏ qua gốc
```purescript
-- Ch 06: Smart Constructor & Aggregate (B1 Ch 3, 6-7 + B2 Ch 5-6)
newtype WidgetCode = WidgetCode String -- raw ctor HIDDEN!
mkWidgetCode :: String -> Either Err WidgetCode
mkWidgetCode s = if matches "^W[0-9]{4}$" s
  then Right (WidgetCode s) else Left InvalidCode
-- mkWidgetCode "G12" == Left "Must match W#### (4 digits)"

derive newtype instance Eq Address -- Value Object structural eq
-- WARNING: Direct line push bypasses Order max-total rule!
```

### Sau: Smart Ctor + Entity ID
```purescript
-- Ch 06: Smart Constructor & Aggregate (B1 Ch 3, 6-7 + B2 Ch 5-6)
newtype WidgetCode = WidgetCode String -- raw ctor HIDDEN!
mkWidgetCode :: String -> Either Err WidgetCode
mkWidgetCode s = if matches "^W[0-9]{4}$" s
  then Right (WidgetCode s) else Left InvalidCode
-- mkWidgetCode "W1234" == Right (WidgetCode "W1234")

instance Eq Customer where eq a b = a.id == b.id -- Entity identity
addOrderLine :: Line -> Order -> Either LimitErr Order -- Root guards total!
```

### Kiểm tra nhanh 30 giây
Vì sao nên giấu constructor thô của WidgetCode?
- [ ] Để file code dài hơn
- **[✓]** Để mọi nơi chỉ tạo được WidgetCode đã kiểm tra hợp lệ
- [ ] Để tắt kiểm tra kiểu
> *Ẩn constructor buộc mọi giá trị phải đi qua hàm tạo thông minh.*

---

## Chương 07: Máy trạng thái bằng Kiểu
*Trung cấp · Act II · Sách 2: Chương 6–7 (Máy trạng thái, Luồng nghiệp vụ) · Deep-link: `#ch07`*

> **Ẩn dụ vật lý:** Giống cửa soát vé chỉ mở khi bạn đã quẹt tấm vé hợp lệ.

### Hàm chỉ nhận đúng trạng thái nguồn hợp lệ
Hàm payCart chỉ nhận ActiveCart, không nhận EmptyCart hay PaidCart. Thanh toán hai lần bị chặn ngay lúc biên dịch.

### Trước: Cờ boolean hở bước chuyển
```purescript
-- Untyped boolean flags (allows illegal transitions!)
type Cart = { items :: Array Item, isPaid :: Boolean }
-- Current: empty (items: 0)
-- WARNING: payCart accepts EmptyCart or double-pays PaidCart!
```

### Sau: Compiler chặn bước sai
```purescript
-- Ch 07: Typed Cart State Machine (B2 Ch 6-7)
data Cart
  = EmptyCart
  | ActiveCart (NonEmptyArray CartItem)
  | PaidCart PaidReceipt

payCart :: ActiveCart -> Payment -> PaidCart
-- Current: empty (items: 0)
-- COMPILER BLOCKED: cannot run that action in empty!
```

### Kiểm tra nhanh 30 giây
Hàm payCart nên nhận kiểu đầu vào nào?
- [ ] Cart (bất kỳ trạng thái nào)
- **[✓]** ActiveCart
- [ ] PaidCart
> *Chỉ nhận ActiveCart đảm bảo giỏ có hàng và chưa thanh toán.*

---

## Chương 08: Typeclass, Semigroup & Fold
*Trung cấp · Act II · Sách 1: Chương 6–11 (Typeclass, Đại số trừu tượng, Fold) · Deep-link: `#ch08`*

> **Ẩn dụ vật lý:** Giống gạch Lego ghép kiểu nhóm nào cũng khớp, cộng thêm tấm nền trống làm phần tử đơn vị.

### Cách đặt ngoặc không làm đổi kết quả
Semigroup tuân theo (a <> b) <> c == a <> (b <> c). Định luật này cho phép chia nhỏ bài toán chạy song song an toàn.

### Fold gập gọn mọi danh sách thành một kết quả
foldl đi từ mempty bên trái; foldr lồng từ bên phải. Cả hai biến [10, 20, 30] thành 60.

### Monoid: Luật kết hợp
```purescript
-- Ch 08: Semigroup & Monoid (B1 Ch 8-9)
-- Domain: sum | op: (+) | mempty: 0
leftAssoc  = (10 + 20) + 30  -- 60
rightAssoc = 10 + (20 + 30)  -- 60
-- Associativity law holds: true
-- Identity: x <> mempty == x
```

### Foldable: Gập phải về 60
```purescript
-- Ch 08: Foldable over List (B1 Ch 10-11)
prices :: List Int
prices = 10 : 20 : 30 : Nil
total = foldr (+) 0 prices  -- (10 + (20 + (30 + 0))) = 60
count = foldl (\n _ -> n + 1) 0 prices  -- 3
```

### Kiểm tra nhanh 30 giây
Monoid bổ sung thêm gì so với Semigroup?
- [ ] Vòng lặp biến đổi
- **[✓]** Phần tử đơn vị rỗng gọi là mempty
- [ ] Truy cập cơ sở dữ liệu
> *mempty giữ nguyên mọi giá trị khi ghép bằng <>.*

---

## Chương 09: Dây chuyền & DI bằng Hàm
*Trung cấp · Act III · Sách 2: Chương 7, 9 (Dây chuyền, Ghép hàm bằng Partial Application) · Deep-link: `#ch09`*

> **Ẩn dụ vật lý:** Giống gắn sẵn đồ nghề lên bàn trước khi bật băng chuyền sản xuất.

### Không cần framework DI container nặng nề
Truyền trước checkCode và checkAddr vào validateOrder. Kết quả còn lại là hàm một tham số nối thẳng vào dây chuyền.

### Trước: OOP Container (3 mocks)
```purescript
-- OOP Container Anti-pattern: hidden constructor wiring
class PlaceOrderService {
  constructor(db, http, logger) { /* 3 stateful mocks needed! */ }
  execute(raw) { /* hidden calls inside method body */ }
}
```

### Sau: Partial App DI (0 mocks)
```purescript
-- Ch 09: Dependency Injection via Partial Application (B2 Ch 9)
validateOrder :: CheckCode -> CheckAddr -> RawOrder -> ValidOrder
validate = validateOrder prodCheckCode prodCheckAddr
price    = priceOrder    prodGetPrice

-- Pipeline ready! Each step takes only 1 Order argument.
```

### Kiểm tra nhanh 30 giây
Functional DDD thay thế DI container bằng cách nào?
- [ ] Biến toàn cục singleton
- **[✓]** Áp dụng từng phần bằng cách truyền hàm phụ trước
- [ ] Lồng khối try/catch
> *Hàm làm tham số cho phép gắn hàm thật hoặc giả mà không cần framework.*

---

## Chương 10: Functor & Bifunctor (lmap)
*Trung cấp · Act III · Sách 1: Chương 12–15 (Functor, Bifunctor, Định luật) · Sách 2: Chương 10 (Lỗi) · Deep-link: `#ch10`*

> **Ẩn dụ vật lý:** Giống sơn lại món hàng bên trong hộp kín mà không phá hỏng nhãn bên ngoài.

### Hai kênh tách biệt bên trong Either
map chỉ biến đổi kênh giá trị Right. lmap chỉ biến đổi kênh lỗi Left để mọi trạm dùng chung một kiểu lỗi.

### Functor: map (+10) on Right
```purescript
-- Ch 10: Functor & Bifunctor (B1 Ch 12-15 + B2 Ch 10)
-- Box: Either String | Op: map
result = map (\n -> n + 10) (Right 100)  -- Right 110
-- Value channel mapped
```

### Bifunctor: lmap on Left
```purescript
-- Ch 10: Functor & Bifunctor (B1 Ch 12-15 + B2 Ch 10)
-- Box: Either String | Op: lmap
result = lmap ValErr (Left "bad")      -- Left (ValErr "bad")
-- Left channel updated
```

### Kiểm tra nhanh 30 giây
Hàm lmap thay đổi phần nào trên Either String Int?
- [ ] Chỉ giá trị Right Int
- **[✓]** Chỉ kênh lỗi Left String
- [ ] Không đổi gì
> *lmap của Bifunctor chỉ đổi kênh lỗi bên trái và giữ nguyên Right.*

---

## Chương 11: Đường ray & Monad
*Trung cấp · Act III · Sách 1: Chương 12–19 (Functor, Applicative, Monad) · Sách 2: Chương 7, 10 (Lỗi) · Deep-link: `#ch11`*

> **Ẩn dụ vật lý:** Giống đường ray song song. Đơn đúng chạy ray xanh; lỗi rẽ gọn xuống ray đỏ mà không sập.

### Khi nào chọn Either, khi nào chọn Applicative V?
Dùng Either (do / >>=) khi bước sau phụ thuộc kết quả bước trước. Dùng Applicative V (ado / <*>) để gom đủ mọi lỗi nhập liệu độc lập.

### Trước: Either báo 1/2 lỗi
```purescript
-- Monadic Either (B1 Ch 18-19 + B2 Ch 10)
placeOrder :: UnvalidatedOrder -> Either PlaceOrderError (Array Event)
placeOrder raw = do
  valid  <- lmap ValidationErr (validateOrder raw) -- SHORT-CIRCUIT!
  priced <- lmap PricingErr    (priceOrder valid)
  let ack = acknowledgeOrder priced
  pure (createEvents priced ack)
-- Result: Left BadWidgetCode
```

### Sau: Applicative V gom 2/2
```purescript
-- Applicative Validation (B1 Ch 16-17 + B2 Ch 10)
validateOrder :: UnvalidatedOrder -> V (NonEmptyArray Err) ValidatedOrder
validateOrder raw = ado
  code <- checkWidget raw.code     -- FAIL: BadWidgetCode
  addr <- checkAddress raw.address -- FAIL: InvalidAddress
  in { code, addr }
-- Result: Invalid [BadWidgetCode, InvalidAddress]
```

### Kiểm tra nhanh 30 giây
Vì sao lmap quan trọng trên đường ray hai làn?
- [ ] Nó âm thầm xóa bỏ lỗi
- **[✓]** Nó đồng nhất nhiều kiểu lỗi về cùng một đường ray
- [ ] Nó tăng tốc CSS
> *lmap bọc lỗi từng bước vào một kiểu tổng chung PlaceOrderError.*

---

## Chương 12: Monad Transformers
*Nâng cao · Act III · Sách 1: Chương 18–21 (Chồng Monad, Monad Transformers) · Deep-link: `#ch12`*

> **Ẩn dụ vật lý:** Giống các khay lọc xếp gọn cho phép một lệnh lift đưa tác vụ async xuyên qua mượt mà.

### San phẳng kim tự tháp lồng nhau
Trộn thủ công cấu hình, lỗi và Aff sẽ lồng sâu 3 cấp. ReaderT Config (ExceptT Err Aff) giữ độ sâu code phẳng ở mức 1.

### Trước: Kim tự tháp lồng 3 cấp
```purescript
-- Pyramid Anti-pattern: nested case/callback indentation (3 levels)
runStep cfg = loadRow cfg \row ->
  case validate row of
    Left err -> pure (Left err)
    Right ok -> case price ok of ... -- deeply nested!
```

### Sau: Chồng AppM phẳng
```purescript
-- Ch 12: Flat Monad Transformer Stack (B1 Ch 20-21)
type AppM a = ReaderT Config (ExceptT Err (Aff)) a
runStep :: AppM OrderId
runStep = do
  cfg <- ask              -- read Config without passing args
  row <- liftAff loadRow  -- 1 lift from Aff
  when bad (throwError InvalidOrder)
  pure row.id
```

### Kiểm tra nhanh 30 giây
Transformer nào cung cấp cấu hình chỉ đọc không cần truyền tay?
- [ ] ExceptT
- **[✓]** ReaderT
- [ ] List
> *ReaderT mang cấu hình môi trường để mọi bước đọc bằng ask.*

---

## Chương 13: Đấu trường Dây chuyền PlaceOrder
*Boss Phần III · Act III · Tổng hợp Phần III: Sách 1 C12–21 + Sách 2 C7, 9–10 · Deep-link: `#ch13`*

> **Ẩn dụ vật lý:** Giống gạt đúng 4 ghi đường sắt để cả đoàn tàu đặt hàng chạy thông qua mọi trạm.

### Bốn ghi đường ray chốt hạ Phần III
Mỗi ca kiểm chứng một mẫu của Phần III. Dùng Undo (Ctrl+Z) hoặc Gợi ý 1–3 để đạt 3 sao.

### Trước: Boss III chưa sửa
```purescript
-- container, raw, no lmap, pyramid
```

### Sau: Boss III 100%
```purescript
-- partial, lmap, V+traverse, AppM
```

### Kiểm tra nhanh 30 giây
Hàm nào biến đổi Array (Either e a) thành Either e (Array a)?
- **[✓]** traverse / sequence
- [ ] lmap
- [ ] mempty
> *sequence và traverse của Traversable đảo lồng giữa danh sách và hiệu ứng.*

---

## Chương 14: Bản đồ Ngữ cảnh & ACL
*Nâng cao · Act IV · Sách 2: Chương 3 (Bản đồ Ngữ cảnh, Lớp Chống Ô nhiễm) · Deep-link: `#ch14`*

> **Ẩn dụ vật lý:** Giống cục chuyển ổ cắm bảo vệ laptop khỏi chuẩn điện khác ở nước ngoài.

### Chặn thay đổi bên ngoài ngay tại biên giới
Khi API cũ đổi zip thành zip_code_v2, Shared Kernel làm gãy 9 file. Lớp ACL khoanh vùng việc sửa gọn vào đúng một dòng.

### Trước: Shared Kernel gãy 9 file
```purescript
-- Shared Kernel Anti-pattern (tight cross-team coupling)
-- Legacy renamed zip -> zip_code_v2
-- Broken domain files across 3 teams: 9!
```

### Sau: ACL chắn gọn 0 file lõi gãy
```purescript
-- Ch 14: Anti-Corruption Layer (B2 Ch 3)
fromLegacy dto = mkAddr dto.zip_code_v2  -- ONLY ACL updated!
-- Order-Taking core files broken: 0
```

### Kiểm tra nhanh 30 giây
Nên xử lý việc API ngoài đổi tên trường ở đâu?
- [ ] Trong mọi module miền
- **[✓]** Bên trong bộ chuyển đổi ACL
- [ ] Trong CSS
> *ACL dịch cấu trúc ngoài một lần duy nhất giúp kiểu miền luôn sạch.*

---

## Chương 15: Kiến trúc Hành & Bánh kẹp thuần
*Nâng cao · Act IV · Sách 1: Chương 22–25 (Effect, Aff, Argonaut JSON) · Sách 2: Chương 1–3, 11–12 (Hành, DTO, Rìa) · Deep-link: `#ch15`*

> **Ẩn dụ vật lý:** Giống bánh kẹp: hai lát Aff xử lý I/O ở trên và dưới; phần nhân logic thuần nằm sạch sẽ ở giữa.

### Không bao giờ tin JSON thô bên trong lõi
Argonaut giải mã gói tin thô ngay ở tường ngoài. Dữ liệu sai bị bật lại trước khi chạm vào lõi nghiệp vụ.

### Trước: Trộn DB/Email (4 mocks)
```purescript
-- Tangled I/O (DB & HTTP inside domain logic)
processOrder :: Json -> Aff Unit
processOrder raw = do
  price <- fetchDbPrice raw    -- DB coupled inside workflow
  sendEmailNow raw.email       -- Side effect mid-calculation
  writeInvoiceNow price        -- Needs 4 mocks to unit test!
```

### Sau: Bánh kẹp thuần (0 mocks)
```purescript
-- Pure I/O Sandwich (B1 Ch 22-25 + B2 Ch 3, 11-12)
handleOrder :: Json -> Aff (Either OrderError (Array Event))
handleOrder rawJson = case decodeJson rawJson of
  Left err -> pure (Left (DtoError err))  -- passed
  Right dto -> do
    catalog <- loadCatalogDb dto.codes    -- 1. Aff Read
    let result = decideOrder catalog dto  -- 2. Pure Core (0 mocks!)
    saveAndPublish result                 -- 3. Aff Write
    pure result
```

### Kiểm tra nhanh 30 giây
Hàm decideOrder trong Bánh kẹp thuần cần bao nhiêu mock khi test?
- **[✓]** 0 mock
- [ ] 4 mock
- [ ] 12 mock
> *Logic quyết định thuần chỉ nhận dữ liệu đã nạp và trả sự kiện, không gọi DB.*

---

## Chương 16: Effect, Aff, CQS & CQRS
*Nâng cao · Act IV · Sách 1: Chương 22–23 (Effect & Aff) · Sách 2: Chương 12 (Lưu trữ, CQS/CQRS) · Deep-link: `#ch16`*

> **Ẩn dụ vật lý:** Giống ray phiếu order cho bếp và bảng hiển thị gọi món chạy song song tách biệt.

### Truy vấn chỉ trả lời; lệnh mới đổi trạng thái
CQRS ghi sự kiện OrderPlaced bất biến và chiếu bảng đọc riêng biệt, giảm tranh chấp khóa về 0.

### Trước: Effect + CRUD khóa bảng
```purescript
-- Ch 16: Effect (sync main thread) + CRUD (B1 Ch 22-23 + B2 Ch 12)
runAll = do p <- syncPrice; a <- syncAddr          -- 480 ms
updateRow :: OrderRow -> Aff OrderRow  -- Shared table lock (180 ms!)
```

### Sau: Aff song song + CQRS (0 ms)
```purescript
-- Ch 16: Aff (async fiber, non-blocking) + CQRS (B1 Ch 22-23 + B2 Ch 12)
runAll = parSequence [ loadPrice ids, loadAddr id ] -- 120 ms
saveOrder :: OrderPlaced -> Aff Unit   -- Write Event Stream
getSummary :: OrderId -> Aff Summary   -- Read Projection (0 ms lock)
```

### Kiểm tra nhanh 30 giây
Lợi ích chính khi tách bảng đọc CQRS khỏi luồng ghi sự kiện là gì?
- **[✓]** Triệt tiêu tranh chấp khóa đọc-ghi và làm rõ mô hình
- [ ] Thay kiểu bằng chuỗi JSON
- [ ] Bỏ xử lý lỗi
> *Bảng đọc riêng luôn nhanh và tránh đụng độ trên bảng ghi.*

---

## Chương 17: HTTPure & Halogen Full-Stack
*Làm chủ · Act IV · Sách 1: Chương 26–30 (FFI, HTTPure Backend, Halogen Frontend) · Deep-link: `#ch17`*

> **Ẩn dụ vật lý:** Giống một bản vẽ gốc dùng chung cho cả nhà máy backend lẫn đội giao diện frontend.

### Không bao giờ lệch API âm thầm giữa server và UI
Đổi tên một trường trong Shared.Order.purs là trình biên dịch báo ngay cả HTTPure lẫn Halogen trước khi triển khai.

### Trước: FFI rủi ro cao
```purescript
-- Ch 17: Full-Stack Shared Types (B1 Ch 26-30)
foreign import unsafePort :: Foreign -> Int  -- CRASH RISK!
import Shared.Order (OrderPlaced) -- HTTPure & Halogen stay synced
```

### Sau: Guarded FFI + 0 lệch API
```purescript
-- Ch 17: Full-Stack Shared Types (B1 Ch 26-30)
parsePort :: Foreign -> Either Err Int  -- Safe decoder gate
-- Renamed orderTotal -> grandTotal in Shared.Order.purs
-- Compiler flags 2 exact places: HTTPure + Halogen (0 silent drift!)
```

### Kiểm tra nhanh 30 giây
Điều gì xảy ra khi đổi tên một trường trong Shared.Order.purs?
- [ ] Frontend lỗi âm thầm trên production
- **[✓]** Compiler báo ngay cả HTTPure lẫn Halogen trước khi triển khai
- [ ] Không thể biên dịch lại nữa
> *Dùng chung một định nghĩa kiểu loại bỏ hoàn toàn lỗi lệch hợp đồng API.*

---

## Chương 18: Tiến hóa cùng trình biên dịch
*Làm chủ · Act IV · Sách 1: Chương 26–30 (FFI, HTTPure, Halogen) · Sách 2: Chương 13 (Tiến hóa thiết kế) · Deep-link: `#ch18`*

> **Ẩn dụ vật lý:** Giống danh sách việc cần làm mà trình biên dịch đánh dấu thẳng lên từng trạm bị ảnh hưởng.

### Sửa kiểu dữ liệu trước, đi theo gạch đỏ sau
Khi bạn thêm phí vận chuyển hay Sum Type VIP, PureScript không cho biên dịch tới khi mọi nhánh đều xử lý đủ luật mới.

### Trước: Luồng cơ bản
```purescript
-- B2 Ch 13 + B1 Ch 26-30: Compiler-Guided Evolution
-- Changes: 0 | Silent runtime bugs: 0
-- CustomerStatus: unchanged
-- OrderLine: no promo code
-- Shipping: flat
-- apiHandler = placeOrderWorkflow
```

### Sau: 4 yêu cầu, 0 lỗi ngầm
```purescript
-- B2 Ch 13 + B1 Ch 26-30: Compiler-Guided Evolution
-- Changes: 4 | Silent runtime bugs: 0
data CustomerStatus = Normal | Vip CustomerId
type OrderLine = { code :: WidgetCode, promo :: Maybe PromoCode }
type PricedOrderWithShipping = { base :: PricedOrder, shipping :: Price }
apiHandler = onlyDuringBusinessHours placeOrderWorkflow
```

### Kiểm tra nhanh 30 giây
Quy tắc kiểm tra giờ mở cửa nên đặt ở đâu?
- [ ] Bên trong từng hàm tính tiền
- **[✓]** Làm hàm bọc ở rìa ngoài HTTPure
- [ ] Trong CSS
> *Bọc ở rìa ngoài giữ nguyên lõi tính giá và dễ tái sử dụng.*

---

## Chương 19: Bàn thực hành Kiến trúc
*Thực hành · Act IV · Tổng hợp Sách 1 (C1–28) + Sách 2 (C4–13) · Deep-link: `#ch19`*

> **Ẩn dụ vật lý:** Giống buồng lái mô phỏng tổng hợp mọi kỹ năng từ Chương 01 đến Chương 18.

### Chẩn đoán và sửa 4 lỗi thực tế
Quan sát cả bốn thanh độ an toàn phản ứng tức thì khi bạn vá lỗi sập, trạng thái phi pháp, đường ray lỗi và tường ranh giới.

### Trước: Ca 4 chưa khóa ranh giới
```purescript
-- dtoGate: false, ioSandwich: false, vipType: false
```

### Sau: Capstone 100% kín
```purescript
-- dtoGate: true, ioSandwich: true, vipType: true
```

### Kiểm tra nhanh 30 giây
Cách nào chặn đứng lỗi im lặng khi đổi nghiệp vụ?
- [ ] Dùng boolean ở khắp nơi
- **[✓]** Dùng ADT rõ nghĩa, hàm toàn phần và tách I/O ra rìa
- [ ] Bỏ qua chữ ký kiểu
> *Kiểu dữ liệu rõ ràng biến lỗi ngầm thành chỉ dẫn tức thì từ compiler.*

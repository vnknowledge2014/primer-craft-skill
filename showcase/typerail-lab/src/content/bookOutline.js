export const BOOK_ACTS = [
  {
    act: 'I',
    title: { en: 'Act I · Foundations', vi: 'Phần I · Nền móng' },
    sub: { en: 'Domain language, purity, currying & tail recursion', vi: 'Ngôn ngữ miền, hàm thuần, currying & đệ quy đuôi' },
    chapters: [
      { id: 'ch01', num: '01', status: 'live', level: { en: 'Novice', vi: 'Nhập môn' }, ref: 'B2 C1–2', title: { en: 'Event Storming & Language', vi: 'Event Storming & Ngôn ngữ' }, summary: { en: 'Model past-tense events and separate context dialects before designing tables.', vi: 'Mô hình hóa sự kiện quá khứ và tách ngôn ngữ từng ngữ cảnh trước khi thiết kế bảng.' } },
      { id: 'ch02', num: '02', status: 'live', level: { en: 'Novice', vi: 'Nhập môn' }, ref: 'B1 C1–2 · B2 C8', title: { en: 'Purity, Memoization & Maybe', vi: 'Hàm thuần, Memo & Maybe' }, summary: { en: 'Replace global leaks and partial crashes with sealed pure total functions.', vi: 'Thay biến toàn cục và hàm dễ sập bằng hàm thuần toàn phần.' } },
      { id: 'ch03', num: '03', status: 'live', level: { en: 'Novice', vi: 'Nhập môn' }, ref: 'B1 C2–5', title: { en: 'Currying, Pipes & Recursion', vi: 'Currying, Pipe & Đệ quy' }, summary: { en: 'Replace mutable loops with pattern matching and O(1) tail recursion.', vi: 'Thay vòng lặp biến đổi bằng khớp mẫu và đệ quy đuôi O(1).' } },
      { id: 'ch04', num: '04', status: 'live', level: { en: 'Act I Boss', vi: 'Boss Phần I' }, ref: 'B1 C1–5 · B2 C1–2, 8', title: { en: 'Pure Pricing Arena', vi: 'Đấu trường Tính giá Thuần' }, summary: { en: 'Pass four escalating cases applying every rule from Act I.', vi: 'Vượt qua 4 bài kiểm tra tăng dần vận dụng toàn bộ Phần I.' } },
    ],
  },
  {
    act: 'II',
    title: { en: 'Act II · Types as Laws', vi: 'Phần II · Kiểu là Luật' },
    sub: { en: 'Algebraic types, smart constructors & typeclasses', vi: 'Kiểu đại số, smart constructor & typeclass' },
    chapters: [
      { id: 'ch05', num: '05', status: 'live', level: { en: 'Beginner', vi: 'Cơ bản' }, ref: 'B1 C3, 8–9 · B2 C4–6', title: { en: 'Types as Walls (ADTs)', vi: 'Kiểu dữ liệu là tường' }, summary: { en: 'Combine AND records and OR sum types to seal six illegal states.', vi: 'Kết hợp bản ghi AND và kiểu tổng OR để khóa 6 trạng thái phi pháp.' } },
      { id: 'ch06', num: '06', status: 'live', level: { en: 'Beginner', vi: 'Cơ bản' }, ref: 'B1 C3, 6–7 · B2 C5–6', title: { en: 'Smart Constructors & Aggregates', vi: 'Smart Constructor & Aggregate' }, summary: { en: 'Guard Value Objects, Entity identity, and Aggregate Root rules.', vi: 'Bảo vệ Value Object, định danh Entity và quy tắc gốc Aggregate.' } },
      { id: 'ch07', num: '07', status: 'live', level: { en: 'Intermediate', vi: 'Trung cấp' }, ref: 'B2 C6–7', title: { en: 'State Machines via Types', vi: 'Máy trạng thái bằng Kiểu' }, summary: { en: 'Model legal cart transitions directly in PureScript sum types.', vi: 'Mô hình hóa các bước chuyển giỏ hàng hợp lệ trực tiếp bằng kiểu tổng.' } },
      { id: 'ch08', num: '08', status: 'live', level: { en: 'Intermediate', vi: 'Trung cấp' }, ref: 'B1 C6–11', title: { en: 'Typeclasses, Semigroup & Folds', vi: 'Typeclass, Semigroup & Fold' }, summary: { en: 'Combine data cleanly with laws, Monoid identities, and folds.', vi: 'Ghép dữ liệu an toàn theo định luật, phần tử đơn vị Monoid và Fold.' } },
    ],
  },
  {
    act: 'III',
    title: { en: 'Act III · Error Rails', vi: 'Phần III · Đường ray Lỗi' },
    sub: { en: 'Functor, Applicative, Monad & Transformers', vi: 'Functor, Applicative, Monad & Transformers' },
    chapters: [
      { id: 'ch09', num: '09', status: 'live', level: { en: 'Intermediate', vi: 'Trung cấp' }, ref: 'B2 C7, 9', title: { en: 'Workflows as Pipelines & DI', vi: 'Dây chuyền & DI bằng Hàm' }, summary: { en: 'Inject dependencies using plain partial application.', vi: 'Tiêm phụ thuộc bằng kỹ thuật áp dụng từng phần.' } },
      { id: 'ch10', num: '10', status: 'live', level: { en: 'Intermediate', vi: 'Trung cấp' }, ref: 'B1 C12–15 · B2 C10', title: { en: 'Functor & Bifunctor (lmap)', vi: 'Functor & Bifunctor (lmap)' }, summary: { en: 'Lift plain functions with map and align error rails with lmap.', vi: 'Nâng hàm thuần bằng map và đồng nhất kênh lỗi bằng lmap.' } },
      { id: 'ch11', num: '11', status: 'live', level: { en: 'Intermediate', vi: 'Trung cấp' }, ref: 'B1 C12–19 · B2 C7, 10', title: { en: 'Railroad, Applicative & Monads', vi: 'Đường ray & Monad' }, summary: { en: 'Compare Either fail-fast with Applicative V error accumulation.', vi: 'So sánh Either dừng sớm với Applicative V gom đủ lỗi.' } },
      { id: 'ch12', num: '12', status: 'live', level: { en: 'Advanced', vi: 'Nâng cao' }, ref: 'B1 C18–21', title: { en: 'Monad Transformers', vi: 'Monad Transformers' }, summary: { en: 'Stack ReaderT and ExceptT over Aff cleanly using lift.', vi: 'Xếp tầng ReaderT và ExceptT trên Aff rõ ràng bằng lift.' } },
      { id: 'ch13', num: '13', status: 'live', level: { en: 'Act III Boss', vi: 'Boss Phần III' }, ref: 'B1 C12–21 · B2 C10', title: { en: 'Full PlaceOrder Rail', vi: 'Dây chuyền PlaceOrder' }, summary: { en: 'Assemble an entire multi-station error-safe workflow.', vi: 'Lắp hoàn chỉnh luồng đặt đơn nhiều trạm an toàn lỗi.' } },
    ],
  },
  {
    act: 'IV',
    title: { en: 'Act IV · Production & Evolution', vi: 'Phần IV · Sản phẩm & Tiến hóa' },
    sub: { en: 'Context maps, DTO gates, Aff, HTTPure & Halogen', vi: 'Bản đồ ngữ cảnh, cổng DTO, Aff, HTTPure & Halogen' },
    chapters: [
      { id: 'ch14', num: '14', status: 'live', level: { en: 'Advanced', vi: 'Nâng cao' }, ref: 'B2 C3', title: { en: 'Bounded Context Maps & ACL', vi: 'Bản đồ Ngữ cảnh & ACL' }, summary: { en: 'Shield domain types from outside schema renames with an ACL.', vi: 'Chắn thay đổi lược đồ ngoài bằng Lớp Chống Ô nhiễm ACL.' } },
      { id: 'ch15', num: '15', status: 'live', level: { en: 'Advanced', vi: 'Nâng cao' }, ref: 'B1 C22–25 · B2 C1–3, 11–12', title: { en: 'Onion, DTO & Pure Sandwich', vi: 'Hành, DTO & Bánh kẹp thuần' }, summary: { en: 'Keep JSON decoding and Aff IO at the edges.', vi: 'Giữ giải mã JSON và Aff I/O hoàn toàn ở rìa ngoài.' } },
      { id: 'ch16', num: '16', status: 'live', level: { en: 'Advanced', vi: 'Nâng cao' }, ref: 'B1 C22–23 · B2 C12', title: { en: 'Effect, Aff, CQS & CQRS', vi: 'Effect, Aff, CQS & CQRS' }, summary: { en: 'Separate sync/async IO and split write events from read views.', vi: 'Tách rõ Effect/Aff và chia luồng ghi sự kiện khỏi bảng đọc.' } },
      { id: 'ch17', num: '17', status: 'live', level: { en: 'Master', vi: 'Làm chủ' }, ref: 'B1 C26–30', title: { en: 'HTTPure & Halogen Full-Stack', vi: 'HTTPure & Halogen Full-Stack' }, summary: { en: 'Carry one pure domain type from backend FFI to Halogen UI.', vi: 'Dùng chung một kiểu miền từ backend FFI tới giao diện Halogen.' } },
      { id: 'ch18', num: '18', status: 'live', level: { en: 'Master', vi: 'Làm chủ' }, ref: 'B1 C26–30 · B2 C13', title: { en: 'Evolve With Compiler', vi: 'Tiến hóa cùng Compiler' }, summary: { en: 'Let compiler errors guide safe business rule changes.', vi: 'Để lỗi biên dịch dẫn đường khi thay đổi nghiệp vụ.' } },
      { id: 'ch19', num: '19', status: 'live', level: { en: 'Capstone', vi: 'Tổng kết' }, ref: 'B1 C1–28 · B2 C4–13', title: { en: 'Master Architect Bench', vi: 'Bàn thực hành Kiến trúc' }, summary: { en: 'Solve four refactoring cases with Undo and live gauges.', vi: 'Giải 4 ca tái cấu trúc với Undo và đồng hồ trực tiếp.' } },
    ],
  },
];

export const ALL_CHAPTERS = BOOK_ACTS.flatMap((a) => a.chapters.map((c) => ({ ...c, act: a.act, actTitle: a.title })));
export const LIVE_CHAPTERS = ALL_CHAPTERS.filter((c) => c.status === 'live');

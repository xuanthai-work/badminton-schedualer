# TASK-84 — Gộp và chạy song song các truy vấn tải dữ liệu

- **Ngày**: 2026-11-15
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: hiệu năng (client), không đổi dữ liệu hay giao diện

## Bối cảnh & yêu cầu
User phản ánh app chậm, không giống PWA. Khảo sát: mỗi lời gọi Supabase mất khoảng 80–105 ms nên các truy vấn độc lập nhưng chạy nối tiếp làm trang chờ lâu: trang chủ gọi `users` → `users` → `matches` (3 vòng), chi tiết trận gọi `matches` → `match_guests` → `expenses`, sổ thu tiền gọi `matches` → `expenses` → `match_guests`.

## Thay đổi theo file
- `src/lib/userProfile.ts`: `ensureUserProfile` trả về `{ name, avatarUrl }` (select `id, name, avatar_url`; nhánh tạo mới trả tên vừa tạo). Các nơi gọi khác (`src/app/page.tsx`) bỏ qua giá trị trả về nên không đổi.
- `src/app/dashboard/page.tsx`: `Promise.all([ensureUserProfile(user), loadMatches(uid)])`, bỏ `fetchUserSummary` ở trang này (hàm vẫn dùng ở `CreateMatchPanel`), `setUserId` ngay sau khi có phiên.
- `src/lib/api/ledger.ts`: hai truy vấn đầu (matches tôi host + expenses tôi là payee) chạy `Promise.all`, xử lý theo đúng thứ tự cũ; truy vấn `match_guests` phụ thuộc kết quả nên vẫn chạy sau.
- `src/lib/api/match.ts` (`fetchMatchDetail`): ba truy vấn `matches`, `match_guests`, `expenses` chạy `Promise.all`, kiểm lỗi theo thứ tự cũ, giữ `return null` khi không có trận.
- `AGENTS.md`: thêm quy tắc chạy song song truy vấn độc lập.

## Kết quả gates
- Dev: `tsc` 0 lỗi, `lint` 0 errors/0 warnings.
- QA (Playwright đo thời điểm bắt đầu yêu cầu, tài khoản test, dữ liệu `QA-TEMP 84 *` đã xóa sạch, 0 lỗi trang):
  - Trang chủ: còn một truy vấn `users` (id, name, avatar_url), truy vấn cũ `users?select=name,avatar_url` biến mất, `matches` bắt đầu cùng lúc với nó (+144 ms và +145 ms, trước đây +171/+254/+335 ms); trang hiện đủ trận và tiêu đề.
  - Chi tiết trận: ba truy vấn bắt đầu ở +150, +152, +154 ms; hiện đúng 2 người chơi; trận không tồn tại vẫn báo "Không tìm thấy lịch".
  - Sổ thu tiền: `matches` và `expenses` cùng +144 ms, `match_guests` ở +224 ms; thẻ trận mở ra đúng 2 người trả, 60.000 ₫/người, tổng 120.000 ₫.
  - Hồ sơ và kho sân vẫn tải bình thường.

## Ghi chú
- Chưa kiểm trực tiếp nhánh tạo hồ sơ cho người dùng mới (cần tài khoản mới); logic insert giữ nguyên, chỉ đổi giá trị trả về.
- Trường hợp tài khoản chỉ là payee (không phải host) trong sổ thu tiền chưa chạy lại vì cần tài khoản thứ hai; truy vấn và thứ tự xử lý giữ nguyên.
- Ở chế độ dev, React StrictMode làm các yêu cầu bị nhân đôi; số liệu trên đếm theo lượt đầu.

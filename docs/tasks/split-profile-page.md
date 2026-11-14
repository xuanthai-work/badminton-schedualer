# TASK-71 — Clean Code: Tách trang Hồ sơ & cài đặt

- **Ngày**: 2026-11-15
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: refactor thuần (một khác biệt hành vi nhỏ đã được duyệt, xem bên dưới)

## Bối cảnh & yêu cầu
`src/app/dashboard/profile/page.tsx` dài 712 dòng với 17 `useState` trong một component. Tách mỗi khối thành component sở hữu state riêng.

## Thay đổi theo file
- `profile/page.tsx`: 712 → 137 dòng, còn phần ghép, mục ngôn ngữ, link kho sân và đăng xuất.
- `useProfile.ts` (mới): tải hồ sơ, auth redirect; export `ProfileRow`.
- `PersonalInfoSection.tsx`, `BankSection.tsx`, `PasswordSection.tsx` (mới): form tự giữ state, khởi tạo từ `profile`.
- `BankSyncSection.tsx` + `SyncBindModal.tsx` (mới): modal là anh em của `<section>` trong fragment để không bị neo theo `backdrop-filter`.

## Kết quả gates (Dev chạy)
- `npx tsc --noEmit`: 0 errors
- `npm run lint`: 0 errors, 0 warnings

## QA
- Đối chiếu từng dòng giữa `page.tsx` cũ và các file mới: chỉ khác phần import, props, khởi tạo state từ `profile`, và bỏ các `setName/setBank*` trong effect tải hồ sơ (đúng như spec).
- Playwright (tài khoản test; dữ liệu ngân hàng và ngôn ngữ đã khôi phục về `null`/`vi`, 0 lỗi console):
  - Trang hiển thị đủ 5 mục, tên đăng nhập điền sẵn, email chỉ đọc, nút lưu tên bị vô hiệu khi chưa đổi.
  - Form ngân hàng: dropdown 15 ngân hàng, chọn Vietcombank, lưu và xác nhận trong DB; thông báo thành công đúng.
  - Form mật khẩu: báo lỗi mật khẩu quá ngắn và không khớp (không gửi mật khẩu hợp lệ).
  - Modal liên kết app Android phủ kín viewport (`0,0,400x900`), có mã QR và nút mở/sao chép; đóng được bằng nút X (modal không bị neo theo section).
- Chưa kiểm được: việc đổi ngôn ngữ giữ nguyên ô nhập dở (khác biệt hành vi đã duyệt), vì dropdown ngôn ngữ không bấm được (xem phát hiện bên dưới). Chưa kiểm upload ảnh đại diện, đổi tên và đổi mật khẩu hợp lệ (ghi vào dữ liệu thật).

## Phát hiện ngoài phạm vi (lỗi có sẵn, JSX không đổi trong task này)
Dropdown ngôn ngữ bị thẻ "Sân thường chơi" ngay bên dưới đè lên: tâm của lựa chọn "English" thuộc về thẻ kho sân (cả hai section đều `relative z-10`, section sau nằm trên). Người dùng khó hoặc không chọn được "English" bằng bấm chuột/chạm. Cần task sửa riêng.

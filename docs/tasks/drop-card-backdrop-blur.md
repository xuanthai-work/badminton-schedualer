# TASK-87 — Bỏ `backdrop-filter` khỏi thẻ nội dung và thanh điều hướng

- **Ngày**: 2026-11-15
- **Dev**: Gemini
- **QA**: Claude — **PASS** (sau 1 lần trả lại)
- **Loại**: hiệu năng cuộn (CSS), không đổi hành vi

## Bối cảnh & yêu cầu
`.glass-panel` (19 file) và `BottomNav` dùng `backdrop-filter: blur(...)`, buộc GPU làm mờ lại vùng phía sau mỗi khung hình khi cuộn; trên Android tầm trung dễ giật. Cần bỏ hiệu ứng ở thẻ nội dung và thanh điều hướng, giữ ở lớp phủ modal.

## Thay đổi theo file
- `src/app/globals.css`: `.glass-panel` bỏ `backdrop-filter` và `-webkit-backdrop-filter`, nền `rgba(15, 23, 42, 0.82)` (trước 0.65). Giữ `.solid-panel` và `body::before` (dải thanh trạng thái PWA).
- `src/components/BottomNav.tsx`: bỏ `backdrop-blur-xl`; nền đặc `bg-slate-950` (lần đầu dùng `/95` làm chữ phía sau lờ mờ hiện xuyên qua nên QA trả lại, xem bên dưới).
- `src/app/dashboard/profile/page.tsx`, `BankSection.tsx`: sửa comment về ngăn xếp z-index (không đổi class).
- `AGENTS.md`: thêm quy tắc không dùng `backdrop-filter` cho thẻ nội dung và thanh điều hướng.

## Kết quả gates
- Dev: `tsc` 0 lỗi, `lint` 0 errors/0 warnings.
- QA (Playwright + ảnh chụp 400px, tài khoản test, dữ liệu `QA-TEMP 87 *` đã xóa, 0 lỗi console): computed style cho thấy `.glass-panel` và `nav` có `backdrop-filter: none` ở trang chủ, sổ thu tiền, hồ sơ; lớp phủ modal vẫn `blur(12px)`; dropdown ngày/giờ/chọn trong hộp thoại tạo trận (4/4) hiển thị đúng và nằm trên cùng; dropdown hồ sơ không bị thẻ nội dung nào đè; trang chủ nhìn như cũ.
- Lần 1 FAIL: thanh điều hướng `bg-slate-950/95` không blur để chữ phía sau (ví dụ "Vietcombank") hiện lờ mờ xuyên qua. Dev đổi thành `bg-slate-950` đặc; ảnh chụp lại sạch.

## Ghi chú
- Dropdown ở hồ sơ mở sát mép dưới màn hình vẫn bị thanh điều hướng (`z-40`) che một phần vì section (`z-30`) thấp hơn; hành vi có từ trước task này, chưa sửa.
- Chưa đo FPS trên điện thoại Android thật; lợi ích hiệu năng dựa trên việc bỏ lớp làm mờ mỗi khung hình.

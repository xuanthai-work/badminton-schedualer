# TASK-81 — Trang "Khoản chưa trả của tôi" và dải nhắc trên trang trận

- **Ngày**: 2026-11-15
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: tính năng (client), không đổi DB/RPC

## Bối cảnh & yêu cầu
Người chơi đăng ký nhiều buổi, host chốt tiền cả hai, nhưng người chơi chỉ thấy phần thanh toán khi mở đúng link từng buổi nên phải đi tìm lại link cũ. Giải pháp (không tài khoản): dựa vào danh tính theo từng trận đã lưu ở `localStorage` (TASK-78) để gom các khoản chưa trả.

## Thay đổi theo file
- `src/app/m/[matchId]/useGuestIdentity.ts`: export `readAllIdentities()`.
- `src/app/m/[matchId]/useMyDebts.ts` (mới): đọc tối đa 30 trận lưu trên máy, gọi `fetchPublicMatch` song song (`Promise.allSettled`), giữ trận đã chốt có chi phí mà người này `yes` và chưa `confirmed`; sắp theo ngày/giờ; tự tải lại khi quay lại tab.
- `src/app/me/page.tsx` (mới): trang `/me` với tổng cần trả, thẻ từng khoản (ngày, giờ, sân, số tiền, huy hiệu chưa trả / chờ xác nhận, nút "Thanh toán" tới `/m/<matchId>`), trạng thái trống và dòng lỗi một phần; có `PullToRefresh`.
- `src/app/m/[matchId]/page.tsx`: dải nhắc "Bạn còn N khoản chưa trả ở buổi khác (số tiền)" dẫn tới `/me`, không tính buổi đang mở.
- `src/lib/i18n/translations.ts`: khối `myDebts` (vi, en).
- `AGENTS.md`: thêm mô tả trang `/me`.

## Kết quả gates
- Dev: `tsc` 0 lỗi, `lint` 0 errors/0 warnings.
- QA (Playwright, tài khoản test, trận `QA-TEMP 81 *` đã xóa sạch, 0 lỗi trang): trận chưa chốt thì `/me` trống và không có dải nhắc; sau khi chốt hai trận `/me` liệt kê đúng hai khoản theo giờ, tổng 120.000 ₫, không tràn ngang ở 400px; dải nhắc ở `/m/A` chỉ đếm buổi khác (1 khoản, 60.000 ₫) và dẫn tới `/me`; nút "Thanh toán" mở `/m/<id>` hiện phần "Thanh toán của bạn" đúng số tiền (tài khoản test chưa có thông tin ngân hàng nên không hiện QR); host xác nhận đã trả thì khoản biến mất và dải nhắc cũng mất; trận đã hủy, trận chưa chốt, trận không tồn tại không hiện; một trận lỗi tải chỉ hiện dòng cảnh báo, các trận còn lại vẫn hiện; máy không có danh tính hiện trạng thái trống; bản tiếng Anh đủ chuỗi.

## Ghi chú
- Giới hạn đã được User chấp nhận: chỉ thấy các buổi đăng ký bằng đúng trình duyệt này (tab ẩn danh hoặc máy khác không thấy).
- Mỗi lần mở `/m/<id>` gọi `get_public_match` cho tối đa 30 trận đã lưu; nếu thấy chậm khi người chơi có rất nhiều trận thì cân nhắc RPC gộp.

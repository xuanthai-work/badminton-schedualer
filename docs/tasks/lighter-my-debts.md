# TASK-86 — Giảm tải `useMyDebts`

- **Ngày**: 2026-11-15
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: hiệu năng (client), không đổi kết quả hiển thị

## Bối cảnh & yêu cầu
`useMyDebts` (TASK-81) gọi `get_public_match` song song cho tới 30 trận lưu trên máy ở mỗi lần mở `/m/[matchId]` và `/me`, và bắn lại toàn bộ mỗi lần quay lại tab. Với người chơi lâu năm đó là hàng chục request tranh băng thông với việc tải trận chính.

## Thay đổi theo file
- `src/app/m/[matchId]/useMyDebts.ts`: thêm tùy chọn `maxMatches`, `excludeMatchId`, `enabled`, `refreshMinMs`; ghi nhớ trận "xong hẳn" (đã xóa, hoặc đã chốt mà không còn nợ: không tham gia, đã trả, phí bằng 0) trong `localStorage` khóa `bs.debts.done.v1`, hạn dùng 14 ngày (phòng host hoàn tác xác nhận); trận còn mở và trận còn nợ vẫn kiểm lại mỗi lần; quay lại tab chỉ tải lại khi đã qua `refreshMinMs`.
- `src/app/m/[matchId]/page.tsx`: `useMyDebts({ maxMatches: 10, excludeMatchId: matchId, enabled: Boolean(data) })`.
- `src/app/me/page.tsx`: `useMyDebts({ refreshMinMs: 3000 })`.

## Kết quả gates
- Dev: `tsc` 0 lỗi, `lint` 0 errors/0 warnings.
- QA (Playwright đếm lời gọi `get_public_match` theo từng trận; 5 trận thật `QA-TEMP 86 *` và 14 danh tính "ma", đã xóa sạch, 0 lỗi console):
  - `/m/<id>` lần 1: 1 lời gọi của trang chính + tối đa 10 của hook, hook không gọi chính trận đang mở và chỉ bắt đầu sau khi trang chính đã gọi xong.
  - Lần 2: không gọi lại trận đã trả (M1) và đã hủy (M4), vẫn kiểm trận còn nợ (M2) và còn mở (M3).
  - Lần 3: chỉ còn 3 lời gọi (trang chính + M2 + M3). Trước task này mỗi lần mở là tới 31.
  - `/me`: còn 2 lời gọi thay vì 16; sau khi chốt M3 và xác nhận M2 đã trả, `/me` liệt kê đúng một khoản (M3), tổng đúng.
  - Dải nhắc ở `/m/<id>` vẫn đếm đúng (1 khoản, 60.000 ₫) và không tính trận đang mở.
  - Quay lại tab: không bắn lại trong 30 giây ở `/m`; ở `/me` không bắn lại trong 3 giây và có tải lại sau đó.

## Ghi chú
- Id trận không hợp lệ (không phải UUID) bị RPC trả 400 và không vào tập "xong hẳn" nên bị thử lại mỗi lần; trường hợp này không xảy ra trong thực tế vì danh tính chỉ được lưu sau khi RPC đăng ký thành công.
- Nếu host hoàn tác xác nhận thanh toán sau khi trận đã vào tập "xong hẳn", khoản đó chỉ hiện lại sau tối đa 14 ngày (hoặc khi xóa dữ liệu trình duyệt).
- Chưa làm RPC gộp ở DB; để dành nếu vẫn chậm với người có rất nhiều khoản đang nợ.

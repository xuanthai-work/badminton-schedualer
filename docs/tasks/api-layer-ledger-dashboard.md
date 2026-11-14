# TASK-74 — Tầng `src/lib/api`, phần 2: ledger + dashboard

- **Ngày**: 2026-11-15
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: refactor thuần, không đổi hành vi

## Bối cảnh & yêu cầu
Phần 2/3 của việc đưa lời gọi Supabase vào `src/lib/api/*`. Miền: sổ thu tiền, danh sách trận trang chủ, xóa trận. Consumer: `debts/*` và `dashboard/page.tsx`.

## Thay đổi theo file
- Mới `src/lib/api/ledger.ts` (`fetchLedger`: nguyên văn 3 query ghép + sắp xếp của `useLedger`) và `src/lib/api/profile.ts` (`fetchUserSummary`).
- `src/lib/api/match.ts`: thêm `deleteMatch`, `fetchHostMatches`.
- `src/lib/types.ts`: `Payer`, `LedgerMatch` chuyển về đây; thêm `HostMatchListItem`.
- `useLedger.ts`, `debts/page.tsx`, `FeeForm.tsx` (dùng `settleMatch` từ TASK-73), `dashboard/page.tsx`: không còn `supabase.` nào.
- `LedgerMatchCard.tsx`, `PayerList.tsx`: chỉ đổi dòng import type.

Hành vi cố ý giữ nguyên (có comment trong code): query `expenses` theo payee và query `match_guests` của ledger vẫn bỏ qua lỗi; `fetchHostMatches` vẫn dùng `||` cho `title`; `fetchUserSummary` vẫn bỏ qua `error`.

## Kết quả gates (Dev chạy)
- `npx tsc --noEmit`: 0 errors
- `npm run lint`: 0 errors, 0 warnings
- grep `supabase.` trong `src/app/dashboard/debts` và `dashboard/page.tsx`: 0 kết quả (QA xác nhận lại)

## QA
- Đối chiếu từng dòng: `select`/`order`/`eq`/`in`, tên kênh `ledger-…` và `dash-matches-…`, thứ tự query, thông báo lỗi giữ nguyên.
- Playwright (tài khoản test; 1 trận mở và 1 trận đã chốt tạm; dọn xong 0 trận/0 guest/0 chi phí, 0 lỗi console):
  - Trang chủ: lời chào và tên hiển thị đúng; chỉ trận đang mở được liệt kê; số người cập nhật theo realtime khi có người mới thêm ở nơi khác (2 → 3) mà không tải lại; xóa trận bằng giao diện xóa khỏi danh sách và khỏi DB.
  - Sổ thu tiền: deep link mở thẻ; xác nhận/bỏ xác nhận thanh toán (đã thu 173.333 → 346.667 → trở lại); xóa người; sửa chi phí 500/240/6 gửi form thành công (tổng 620.000, còn 2 người, đã thu 310.000); xóa trận bằng giao diện.
- Đã kiểm thêm hai việc còn dở ở TASK-70: nút xóa trận và nút gửi form sửa chi phí.

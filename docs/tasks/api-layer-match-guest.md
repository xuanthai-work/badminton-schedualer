# TASK-73 — Tầng `src/lib/api`, phần 1: match + guest

- **Ngày**: 2026-11-15
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: refactor thuần (một khác biệt ở đường lỗi, xem Ghi chú)

## Bối cảnh & yêu cầu
Phần 1/3 của việc đưa các lời gọi Supabase vào `src/lib/api/*` (thiết kế trong `roadmap.md`). Miền: match, guest, settle, Storage bill, realtime, session; consumer là trang chi tiết trận (host) và trang công khai `/m/[matchId]`.

## Thay đổi theo file
- Mới `src/lib/api/`: `errors.ts` (`hasErrorCode`), `auth.ts` (`getSessionUser`), `match.ts` (`fetchMatchDetail`, `fetchPublicMatch`, `setRsvpLocked`, `setCourtBillUrl`), `guest.ts` (`guestRsvp`, `hostAddGuest`, `hostRemoveGuest`, `confirmGuestPayment`), `expense.ts` (`settleMatch`), `storage.ts` (`uploadPublicFile`, `removeStorageObject`), `realtime.ts` (`subscribeToTables`).
- `src/lib/types.ts`: thêm `HostMatch`, `Payee`, `PublicMatchData`.
- `useMatchDetail.ts`, `dashboard/matches/[matchId]/page.tsx`, `usePublicMatch.ts`, `m/[matchId]/page.tsx`, `m/[matchId]/layout.tsx`: không còn `supabase.` nào; dùng API.
- `ClosedMatchGuestList.tsx`, `GuestPayment.tsx`: chỉ đổi import type.

Quy ước API: ném lỗi (cùng message như cũ), không gọi `t()`, map camelCase trong API.

## Kết quả gates (Dev chạy)
- `npx tsc --noEmit`: 0 errors
- `npm run lint`: 0 errors, 0 warnings
- grep `supabase.` trên 5 consumer: 0 kết quả (QA xác nhận lại)

## QA
- Đối chiếu từng dòng: tên bảng/RPC/tham số `p_*`, `select`/`order`, bucket, tên kênh (`match-<id>-…`, `public-match-<id>-…`) và bộ lọc realtime giữ nguyên; thông báo lỗi giữ nguyên.
- Playwright chạy lại bộ hồi quy (trận tạm, tài khoản test; dọn xong 0 trận/0 guest/0 chi phí, 0 lỗi console ngoài HTTP 400 dự kiến của `guest_rsvp` khi thử `secret` sai):
  - Trang chi tiết trận: tải đúng, modal thêm/xóa người (RPC `host_add_guest`, `host_remove_guest`), form chi phí và phép chia, khóa/mở đăng ký, tải lại giữ trạng thái.
  - Trang công khai: lightbox, dialog tên (chặn trùng, đổi tên), danh tính lưu `secret`, khóa đăng ký, luồng `unauthorized_guest` xóa danh tính, trận đã chốt và chọn "Đây là tôi" không ghi đè danh tính.
  - Storage bill: từ chối tệp không phải ảnh; tải ảnh PNG lên bucket `court-bills` và `court_bill_url` được ghi; hiển thị thumbnail và lightbox ở trang host; file trong bucket đã được xóa sau kiểm.
- Chưa kiểm trên trình duyệt: `settleMatch` từ trang chi tiết trận (đóng trận; đã kiểm gián tiếp qua RPC `settle_match` trong bộ hồi quy), `confirmGuestPayment` từ trang chi tiết (đã kiểm ở trang Sổ thu tiền qua cùng RPC), và nhánh thay ảnh bill cũ (`removeStorageObject`, UI chỉ cho tải khi chưa có ảnh).

## Ghi chú
- Khác biệt ở đường lỗi: trước đây `load()` gọi `setMatch` ngay sau query `matches`, rồi mới query guests/expenses; nếu query sau lỗi thì vẫn hiện trận kèm thông báo lỗi. Nay `fetchMatchDetail` chỉ trả dữ liệu khi cả 3 query thành công, nên lỗi ở query sau hiện màn hình lỗi không có trận. Chỉ ảnh hưởng khi mạng/DB lỗi giữa chừng; chấp nhận.
- `handleRemoveGuest` thêm điều kiện `!matchId` (do kiểu `string` của tham số), không đổi hành vi thực tế.

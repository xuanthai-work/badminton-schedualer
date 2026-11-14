# TASK-68 — Clean Code: Tách page chi tiết trận đấu

- **Ngày**: 2026-11-14
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: refactor thuần, không đổi hành vi

## Bối cảnh & yêu cầu
`src/app/dashboard/matches/[matchId]/page.tsx` dài 1105 dòng (16 `useState`, tải dữ liệu, realtime, handler, 2 modal, lightbox, 2 component phụ trong một file). Tách thành file nhỏ, JSX/logic di chuyển nguyên văn.

## Thay đổi theo file
- `page.tsx`: 1105 → 686 dòng, còn phần ghép và các handler nghiệp vụ.
- `useMatchDetail.ts` (mới): tải dữ liệu, auth redirect, realtime, tự tải lại khi tab hiện lại; giữ `courtFee`/`shuttleFee` trong hook để `load()` vẫn ghi đè mỗi lần tải.
- `ParticipantList.tsx`, `RemoveGuestModal.tsx`, `AddGuestModal.tsx`, `BillLightbox.tsx` (mới): component trình bày; lightbox kèm khóa cuộn và Escape.
- `src/components/FeeInput.tsx` (mới): dùng chung, thêm prop `compact` (`py-2.5`), mặc định `py-3`. TASK-70 sẽ dùng lại.
- `src/lib/courtBill.ts` (mới): hằng số và `extractBillPath`.

## Kết quả gates (Dev chạy)
- `npx tsc --noEmit`: 0 errors
- `npm run lint`: 0 errors, 0 warnings

## QA
- `git diff -w` trên `page.tsx`: chỉ còn import, lời gọi hook và props của component mới; phần còn lại chỉ đổi thụt lề. Các file mới đối chiếu với code gốc: giữ nguyên className, i18n key, query Supabase.
- Playwright: đăng nhập tài khoản test thành công (dashboard hiển thị), nhưng tài khoản chưa có buổi đánh nên **chưa kiểm được tương tác** trang chi tiết (modal, lightbox, form chi phí) trên trình duyệt. Cần User tự xem nhanh.
- Ghi chú nhỏ: `BillLightbox` nhận `onClose` inline nên effect chạy lại mỗi lần render của page; vô hại (cleanup khôi phục `overflow` trước khi đặt lại), có thể dọn ở TASK-73.

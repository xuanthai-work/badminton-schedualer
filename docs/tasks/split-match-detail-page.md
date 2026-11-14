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
- Playwright (tài khoản test, tạo trận tạm rồi xóa, dọn xong 0 trận/0 guest còn lại, 0 lỗi console): trang tải đúng tiêu đề và danh sách 3 người; modal thêm người mở/đóng; modal xóa người xác nhận qua RPC `host_remove_guest` và danh sách cập nhật; form chi phí render 3 `FeeInput` với `py-3`, nhập 400/240/6 ra tiền sân 400.000, tiền cầu 120.000, tổng 520.000, chia đúng theo số người; nút khóa/mở đăng ký đổi trạng thái và lưu qua reload.
- Chưa kiểm trên trình duyệt: `BillLightbox` (cần tải ảnh bill lên Storage, sẽ để lại file rác nên bỏ qua) và nút "Quyết toán". User nên xem nhanh lightbox bằng mắt.
- Ghi chú nhỏ: `BillLightbox` nhận `onClose` inline nên effect chạy lại mỗi lần render của page; vô hại (cleanup khôi phục `overflow` trước khi đặt lại), có thể dọn ở TASK-73.

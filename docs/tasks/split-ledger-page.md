# TASK-70 — Clean Code: Tách trang Sổ thu tiền & dùng chung `RemoveGuestModal`

- **Ngày**: 2026-11-14
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: refactor thuần, không đổi hành vi

## Bối cảnh & yêu cầu
`src/app/dashboard/debts/page.tsx` dài 875 dòng (truy vấn 3 bước, realtime, handler, thẻ trận, danh sách người trả tiền, modal xóa, `FeeForm`, `FeeInput`). Có ba chỗ trùng với code đã tách ở TASK-68: `FeeInput` (chỉ khác padding), modal xóa người tham gia, và `PayStatus` so với `PaymentStatus`.

## Thay đổi theo file
- `debts/page.tsx`: 875 → 218 dòng, còn Suspense, state UI và handler.
- `debts/useLedger.ts` (mới): type `Payer`/`LedgerMatch`, `one`, `load` (3 query + ghép), redirect, realtime `match_guests`, visibility/focus.
- `debts/LedgerMatchCard.tsx`, `debts/PayerList.tsx`, `debts/FeeForm.tsx` (mới); `FeeForm` dùng `<FeeInput compact />` ở cả 3 ô, bỏ `FeeInput` cục bộ.
- `src/components/RemoveGuestModal.tsx` (mới, dùng chung): prop `guest: { name: string }`; bản cũ trong `dashboard/matches/[matchId]` bị xóa, page đó chỉ đổi dòng import.
- `PayStatus` được thay bằng `PaymentStatus` từ `@/lib/types`.

## Kết quả gates (Dev chạy)
- `npx tsc --noEmit`: 0 errors
- `npm run lint`: 0 errors, 0 warnings

## QA
- Đối chiếu từng dòng giữa `page.tsx` cũ và các file mới: không mất/thêm logic, className, i18n key hay query ngoài phần đổi props/import và các thay đổi đã duyệt (thứ tự className khung modal).
- Playwright (tài khoản test; trận tạm có 3 người, chốt bằng RPC `settle_match`; dọn xong 0 trận/0 guest/0 chi phí, 0 lỗi console):
  - Deep link `?matchId=` tự mở rộng thẻ; thu gọn/mở lại hoạt động; số liệu tổng/đã thu/còn thiếu đúng.
  - Xác nhận rồi bỏ xác nhận thanh toán của một người qua RPC `confirm_guest_payment`.
  - Modal xóa người: hủy được; xác nhận xóa qua `host_remove_guest`, danh sách còn 2 người và số liệu cập nhật.
  - Form sửa chi phí: 3 ô `FeeInput` đều `py-2.5`; nhập 400/240/6 ra tiền cầu 120.000, tổng 520.000, chia đúng.
- Chưa chứng minh trên trình duyệt: nút xóa trận từ thẻ (hộp thoại xác nhận) và nút "Cập nhật chi phí" gửi form; logic không đổi trong diff.

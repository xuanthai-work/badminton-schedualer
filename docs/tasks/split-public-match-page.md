# TASK-69 — Clean Code: Tách trang công khai `/m/[matchId]` & dùng chung `BillLightbox`

- **Ngày**: 2026-11-14
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: refactor thuần, không đổi hành vi

## Bối cảnh & yêu cầu
`src/app/m/[matchId]/page.tsx` dài 887 dòng (tải dữ liệu, realtime, danh tính guest, RSVP, dialog tên, lightbox, 4 component phụ). Lightbox bill trùng hệt `BillLightbox` đã tách ở TASK-68. Task cũng dọn điểm đã ghi nhận ở TASK-68: effect của `BillLightbox` chạy lại mỗi lần page render vì `onClose` inline.

## Thay đổi theo file
- `src/app/m/[matchId]/page.tsx`: 887 → 381 dòng, còn phần ghép + `submitRsvp`/`handleRsvp`/`handleDialogSubmit`.
- `usePublicMatch.ts`, `useGuestIdentity.ts` (mới): hook tải dữ liệu/realtime/visibility và danh tính guest (`Identity`, `IDENTITY_KEY`, `newGuestId`, `saveIdentity`, `clearIdentity`).
- `PeopleList.tsx`, `ClosedMatchGuestList.tsx`, `GuestPayment.tsx` (kèm `CopyRow`), `NameDialog.tsx` (mới).
- `src/components/BillLightbox.tsx` (mới, dùng chung): giữ `onClose` trong ref, effect khóa cuộn/Escape chỉ chạy một lần khi mở; bản cũ trong dashboard bị xóa, dashboard `page.tsx` chỉ đổi dòng import.

## Kết quả gates (Dev chạy)
- `npx tsc --noEmit`: 0 errors
- `npm run lint`: 0 errors, 0 warnings

## QA
- `git diff -w` trên hai page: chỉ còn import, lời gọi hook/component và props; `GuestPayment` giống hệt bản cũ (mã chuyển khoản `BSCHEL` nguyên vẹn).
- Playwright (đăng nhập tài khoản test làm host, người chơi ở các trình duyệt ẩn danh; trận tạm đã xóa, dọn xong 0 trận/0 guest/0 chi phí):
  - Lightbox mở, khóa cuộn; Escape và nút Đóng đều đóng và khôi phục `overflow`.
  - Dialog tên: chặn trùng tên phía client, hủy được; tham gia lưu identity kèm `secret`; đổi tên điền sẵn tên cũ và cập nhật danh sách; reload giữ identity.
  - Khóa đăng ký: thiết bị mới không còn nút tham gia, hiện thông báo khóa.
  - `secret` bị sửa sai rồi thao tác: identity bị xóa khỏi `localStorage` (luồng `unauthorized_guest`), trang không báo lỗi.
  - Trận đã chốt: chọn "Đây là tôi (Xem QR)" hiển thị phần thanh toán và **không** ghi identity vào `localStorage`.
  - Lỗi console duy nhất: HTTP 400 từ `guest_rsvp` ở bước thử `secret` sai, đúng như thiết kế.
- Chưa kiểm: hiển thị mã QR và mã `BSCHEL` (tài khoản test chưa cấu hình ngân hàng nhận tiền); đã đối chiếu diff bằng văn bản.

## Ghi chú
Dev dùng `queueMicrotask` khi đồng bộ identity từ `localStorage` trong `useGuestIdentity` để tuân thủ quy tắc `react-hooks/set-state-in-effect`; hành vi không đổi.

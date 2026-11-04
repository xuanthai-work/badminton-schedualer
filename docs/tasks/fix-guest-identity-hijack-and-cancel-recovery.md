# TASK-66: Sửa Lỗi Cướp Danh Tính Khi Xem QR & Tự Động Giải Phóng Danh Tính Khi Bấm Hủy Đăng Ký

## 1. Thông Tin Chung
- **Task ID**: TASK-66
- **Ngày hoàn thành**: 2026-11-04
- **Trạng thái QA**: **PASS**
- **Phạm vi tác động**:
  - `src/app/m/[matchId]/page.tsx`

---

## 2. Bối Cảnh & Vấn Đề
Dựa trên phản hồi thực tế từ người dùng khi truy cập link trận đấu (`/m/[matchId]`):
1. **Lỗi "1 xác 3 hồn" (bị nhận diện nhầm thành danh tính người khác)**:
   - Nhiều người dùng mở link trận đấu mới lần đầu nhưng màn hình đã hiển thị *"Bạn đã đăng ký tham gia"*, kèm badge `[Bạn]` gán vào tên của người khác (ví dụ: `lam [Bạn]`).
   - **Nguyên nhân gốc rễ**: Ở tính năng xem VietQR của trận đã chốt sổ (`ClosedMatchGuestList` - TASK-39), khi người dùng bấm vào tên bất kỳ ai trong danh sách để xem mã QR (hoặc thanh toán hộ), sự kiện `onSelect` đã gọi `saveIdentity({ id: guest.guestId, name: guest.name })`. Lệnh này đã lưu đè `guest_id` của người đó vào `localStorage` của thiết bị mà không có `guest_secret`. Khi người đó mở link một trận đấu mới mà bạn "lam" thật đã đăng ký, thiết bị đọc `localStorage` thấy trùng `guest_id` nên tự động nhận nhầm.
2. **Lỗi không thể ấn "Hủy đăng ký"**:
   - Khi người bị nhận diện nhầm bấm nút *"Hủy đăng ký"*, hệ thống gửi yêu cầu lên server nhưng thiếu `guest_secret` hợp lệ (secret thật chỉ nằm ở máy người đăng ký gốc).
   - Server RPC `guest_rsvp` kiểm tra bảo mật và từ chối với lỗi `unauthorized_guest`.
   - Giao diện trước đây chỉ hiển thị thông báo lỗi mà không xóa danh tính rác khỏi `localStorage`, khiến người dùng bị kẹt cứng trong danh tính của người khác, không hủy được và cũng không thể đăng ký tên của chính mình.

---

## 3. Chi Tiết Triển Khai
1. **Gỡ bỏ nguồn cơn cướp danh tính (`ClosedMatchGuestList`)**:
   - Trong `src/app/m/[matchId]/page.tsx`, xóa bỏ hoàn toàn lệnh `saveIdentity` trong sự kiện `onSelect` của `<ClosedMatchGuestList>`.
   - Bấm vào tên để xem VietQR tiền sân chỉ cập nhật state hiển thị `selectedGuestId`, tuyệt đối không lưu đè danh tính vào `localStorage`.
2. **Tự động giải phóng danh tính rác khi bấm "Hủy đăng ký"**:
   - Trong hàm `submitRsvp`, khi server trả về lỗi `unauthorized_guest`:
     - Tự động xóa danh tính không hợp lệ khỏi thiết bị: `window.localStorage.removeItem(IDENTITY_KEY)`.
     - Reset state: `setIdentity(null)` và xóa thông báo lỗi `setError("")`.
     - Gọi `load()` và rung phản hồi `triggerHaptic("warning")`.
   - Nhờ đó, người bị nhận diện nhầm khi bấm *"Hủy đăng ký"* sẽ lập tức được giải phóng, giao diện trở về trạng thái hiển thị nút to **`Tham gia`** màu xanh để họ tự do đăng ký tên thật của mình.
   - Bản ghi của người chơi thật trên server vẫn được bảo vệ nguyên vẹn, không bị xóa nhầm.

---

## 4. Kết Quả Nghiệm Thu (Acceptance Criteria)
- [x] Bấm vào tên bất kỳ ai trong danh sách thanh toán ở trận đã chốt sổ để xem QR KHÔNG lưu đè danh tính vào `localStorage`.
- [x] Khi một thiết bị bị nhận diện nhầm thành tên người khác (thiếu secret):
  - Bấm **"Hủy đăng ký"** tự động xóa sạch danh tính nhầm khỏi `localStorage` và state.
  - Giao diện lập tức quay về hiển thị nút to **"Tham gia"** màu xanh.
  - Người dùng bấm **"Tham gia"** và đăng ký tên thật bình thường.
  - Người chơi thật trong danh sách tham gia không bị xóa nhầm khỏi trận đấu.
- [x] Đã vượt qua toàn bộ Verification Gates:
  - Lint: `npm run lint` -> **PASS**
  - Typecheck: `npx tsc --noEmit` -> **PASS**
  - Build: `npm run build` -> **PASS**

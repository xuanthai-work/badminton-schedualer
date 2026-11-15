# TASK-80 — Máy đã nhớ tên thì "Tham gia" đăng ký ngay

- **Ngày**: 2026-11-15
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: thay đổi hành vi UI (client), không đổi DB/RPC

## Bối cảnh & yêu cầu
Sau TASK-78, máy đã nhớ tên vẫn phải qua hộp thoại nhập tên (tên điền sẵn) khi mở link trận mới. User quyết định bỏ bước này: máy đã nhớ tên thì bấm "Tham gia" là đăng ký ngay; chấp nhận rủi ro đăng ký nhầm vì đã có nút "Không phải tôi" (TASK-78) để sửa.

## Thay đổi theo file
- `src/app/m/[matchId]/page.tsx`: `handleRsvp` — khi chưa có danh tính cho trận nhưng `lastName` có giá trị thì `submitRsvp(newGuestId(), lastName, status)` ngay; nếu tên nhớ trùng người `yes` khác trong trận thì báo `errDuplicateName` và mở hộp thoại điền sẵn tên để đổi; máy chưa nhớ tên vẫn mở hộp thoại ô trống.
- `AGENTS.md`: thêm câu mô tả hành vi vào dòng danh tính guest.

## Kết quả gates
- Dev: `tsc` 0 lỗi, `lint` 0 errors/0 warnings.
- QA (Playwright, tài khoản test, trận `QA-TEMP 80 *` đã xóa sạch, 0 lỗi trang): máy mới hiện hộp thoại ô trống; máy đã nhớ tên bấm "Tham gia" đăng ký ngay (badge, dòng "Đang đăng ký với tên", hàng `yes` trên server, danh tính kèm secret); "Không phải tôi" chuyển hàng sang `no`, xóa danh tính và tên nhớ, lần sau hiện hộp thoại trống; tên nhớ trùng người khác báo lỗi, mở hộp thoại điền sẵn và không đăng ký; hủy rồi tham gia lại, đổi tên, trận khóa đăng ký (không có nút tham gia) và trận đã chốt (không tự đăng ký) đều như cũ.

## Ghi chú
- Rủi ro đã được User chấp nhận: người mượn máy sẽ bị đăng ký dưới tên cũ cho đến khi bấm "Không phải tôi".

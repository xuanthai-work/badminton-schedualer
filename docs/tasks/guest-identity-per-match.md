# TASK-78 — Danh tính guest theo từng trận (sửa lỗi nhận nhầm người)

- **Ngày**: 2026-11-15
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: sửa lỗi (client), không đổi DB/RPC

## Bối cảnh & yêu cầu
Nhiều người chơi báo mở link `/m/<matchId>` thì bị nhận nhầm thành người khác. Khảo sát: RPC `guest_rsvp` đúng, lỗi ở client.
1. Danh tính guest lưu ở một key chung `badminton_guest_identity` cho cả trình duyệt; mở trận mới, bấm "Tham gia" là đăng ký ngay bằng tên cũ, không hỏi lại.
2. Nút "Hủy đăng ký" chỉ đổi status `no`, không xóa danh tính.
3. `handleDialogSubmit` lưu danh tính trước khi RPC chạy: rơi `secret`, và lưu danh tính chưa từng đăng ký khi RPC lỗi (`duplicate_name`).
4. Không có cách tự thoát khỏi danh tính sai.

## Thay đổi theo file
- `src/app/m/[matchId]/useGuestIdentity.ts`: viết lại. Danh tính lưu theo trận trong `badminton_guest_identities` (map matchId → {id, name, secret}); tên gần nhất ở `badminton_guest_last_name` (chỉ để gợi ý điền sẵn); `clearIdentity({ forgetName })` luôn xóa key cũ; `adoptLegacy(guestIds)` chỉ nhận danh tính ở key cũ khi `guest_id` đó đang có trong danh sách trận này.
- `src/app/m/[matchId]/page.tsx`: `submitRsvp` trả boolean và là nơi duy nhất ghi danh tính (sau RPC thành công); bỏ `saveIdentity` trước RPC; mở hộp thoại nhập tên điền sẵn tên gợi ý thay vì tự đăng ký; thêm `handleNotMe` (hủy dòng đang `yes` rồi xóa danh tính và tên gợi ý); dòng "Đang đăng ký với tên: X · Không phải tôi"; effect `adoptLegacy`.
- `src/lib/i18n/translations.ts`: thêm `publicMatch.usingName`, `publicMatch.notMe` (vi, en).
- `AGENTS.md`: cập nhật dòng danh tính guest theo từng trận.

## Kết quả gates
- Dev: `npx tsc --noEmit` 0 lỗi; `npm run lint` 0 errors, 0 warnings.
- QA (Playwright, tài khoản test, hai ngữ cảnh trình duyệt riêng, trận `QA-TEMP 78 A/B` đã xóa sạch): 25/25 kiểm tra đạt, 0 lỗi trang. Gồm: đăng ký lưu theo trận; tải lại vẫn nhận ra; trận khác hỏi tên với tên cũ điền sẵn và không tự đăng ký; trùng tên không lưu danh tính; hủy rồi tham gia lại không hỏi tên; đổi tên giữ `secret`; "Không phải tôi" hủy dòng trên server và xóa danh tính cùng tên gợi ý; key cũ chỉ được nhận ở trận có `guest_id` đó; `unauthorized_guest` xóa danh tính; trận đã chốt chọn tên người khác không ghi đè danh tính.

## Ghi chú
- Không có migration SQL.
- Việc còn lại từ khảo sát này (chưa làm): che `guest_secret` và xóa RPC `guest_submit_payment` chết (TASK-B), webhook kiểm số tiền (TASK-C), trang "Khoản của tôi" trên máy người chơi.

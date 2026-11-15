# TASK-88 — Chuyển hai script SQL cũ tham chiếu `guest_secret` vào `supabase/archive/`

- **Ngày**: 2026-11-15
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: dọn dẹp (di chuyển file, không đổi nội dung)

## Bối cảnh & yêu cầu
Sau TASK-79 (`guest_secret` sang bảng `match_guest_secrets`), hai migration cũ vẫn tham chiếu cột đã xóa và định nghĩa lại `guest_rsvp` theo bản cũ; chạy lại sẽ lỗi hoặc ghi đè `guest_rsvp` bằng bản cũ, làm hỏng bảo mật. Theo quy ước dự án (script đã áp dụng nằm trong `supabase/archive/`), chuyển chúng vào đó.

## Thay đổi theo file
- `supabase/enforce-unique-guest-name.sql` → `supabase/archive/enforce-unique-guest-name.sql` (TASK-63).
- `supabase/lock-registration-and-remove-water-fee.sql` → `supabase/archive/lock-registration-and-remove-water-fee.sql` (TASK-54).
- Không đổi nội dung, không đụng `reset-database.sql` hay `hide-guest-secret.sql`.

## Kết quả gates
- Dev: `git diff -M --cached` hiện hai rename 100%; `tsc` 0 lỗi, `lint` 0 errors.
- QA: `git status` chỉ có hai rename; `supabase/` cấp ngoài còn đúng 5 file (`add-court-bill-image.sql`, `hide-guest-secret.sql`, `host-add-guest.sql`, `remove-court-no.sql`, `reset-database.sql`); `tsc` toàn dự án sạch trước khi push.

## Ghi chú
- Ba script cũ còn lại (`add-court-bill-image.sql`, `host-add-guest.sql`, `remove-court-no.sql`) cũng đã áp dụng từ lâu nhưng không tham chiếu `guest_secret`; giữ nguyên theo yêu cầu của User.
- Tài liệu trong `docs/` vẫn nhắc đường dẫn cũ như lịch sử nhiệm vụ.

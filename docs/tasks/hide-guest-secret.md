# TASK-79 — Che `guest_secret`, xóa RPC `guest_submit_payment`

- **Ngày**: 2026-11-15
- **Dev**: Gemini
- **QA**: Claude — **PASS** (sau khi User chạy migration)
- **Loại**: bảo mật (migration SQL), không đổi code TypeScript

## Bối cảnh & yêu cầu
`match_guests` có cột `guest_secret` (mã chống mạo danh) nhưng cho `select` công khai, nên ai cũng đọc được qua REST hoặc realtime (bảng `replica identity full`) rồi hủy/sửa đăng ký thay người khác. Cần che secret. Đồng thời xóa RPC `guest_submit_payment` (client không gọi ở đâu), giữ trạng thái `submitted`.

Hướng sửa: chuyển secret sang bảng riêng `match_guest_secrets` (RLS bật, không policy, thu hồi mọi quyền của `anon`/`authenticated`), chỉ RPC `security definer` truy cập. Không dùng column grant vì realtime không áp column privilege.

## Thay đổi theo file
- `supabase/hide-guest-secret.sql` (mới, idempotent, một transaction): tạo `match_guest_secrets`, chép secret cũ, thay `guest_rsvp` (đọc/ghi secret ở bảng mới, guest mới luôn nhận secret do server sinh, guest do host thêm không có secret nên chỉ host sửa được), xóa `guest_submit_payment`, rồi `drop column guest_secret`.
- `supabase/reset-database.sql`: thêm bảng secrets (và vào danh sách `drop table`), bỏ cột `guest_secret`, thay `guest_rsvp`, xóa mục `guest_submit_payment`.
- `AGENTS.md`: cập nhật dòng mô tả secret lưu ở bảng riêng.

## Kết quả gates
- Dev: `tsc` 0 lỗi, `lint` 0 errors (không đổi TypeScript); SQL soát bằng mắt, so khớp hai file.
- User đã chạy migration trên Supabase.
- QA (REST anon + Playwright, tài khoản test, dữ liệu thử đã xóa): `select guest_secret` trả `42703` (cột không tồn tại); `match_guest_secrets` trả `42501` (permission denied); `select *` trên `match_guests` không có secret; `guest_submit_payment` trả 404; payload realtime của anon không chứa secret. RPC: guest mới nhận secret server; secret sai hoặc thiếu trả `unauthorized_guest`; secret đúng hủy/đăng ký lại và nhận lại đúng secret; secret do client chọn cho guest mới bị bỏ qua; guest do host thêm không bị chiếm, host vẫn sửa được; `host_add_guest`/`host_remove_guest` chạy; khóa đăng ký chặn người mới nhưng người cũ vẫn hủy được. Hồi quy giao diện `/m/[matchId]` của TASK-78: 25/25.

## Ghi chú
- Secret của người đăng ký trước migration được chép sang bảng mới; chưa kiểm trực tiếp từng dòng vì bảng không đọc được từ client, nhưng không có lỗi nào trong các luồng đã chạy.
- Hai script cũ `enforce-unique-guest-name.sql` và `lock-registration-and-remove-water-fee.sql` vẫn tham chiếu `guest_secret`: đừng chạy lại sau migration này (nên đưa vào `supabase/archive/` ở một task dọn dẹp).

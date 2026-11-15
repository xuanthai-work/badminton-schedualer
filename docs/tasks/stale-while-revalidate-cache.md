# TASK-85 — Bộ nhớ đệm "hiện ngay, làm mới nền" cho các tab chính

- **Ngày**: 2026-11-15
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: hiệu năng / cảm giác PWA (client), không đổi dữ liệu server

## Bối cảnh & yêu cầu
Mỗi lần chuyển tab (Trang chủ / Sổ thu tiền / Tài khoản) hoặc mở lại app, trang hiện khung xương rồi chờ truy vấn. Cần hiện ngay dữ liệu lần trước rồi làm mới ở nền (stale-while-revalidate), không thêm thư viện.

## Thay đổi theo file
- `src/lib/cache.ts` (mới): `readCache`, `writeCache`, `clearCache` (bộ nhớ + `localStorage`, tiền tố `bs.cache.v1.`).
- `src/app/dashboard/page.tsx`: đọc cache `matches:<uid>` và `summary:<uid>` trong `init` (không đọc trong khởi tạo `useState` để tránh lệch hydration), ghi lại sau mỗi lần tải; lỗi chỉ hiện khi chưa có cache.
- `src/app/dashboard/debts/useLedger.ts`: cache `ledger:<uid>` tương tự.
- `src/app/dashboard/profile/useProfile.ts`: cache `profile:<uid>`; một effect ghi cache mỗi khi `profile` đổi (kể cả khi sửa qua các section).
- `src/lib/api/auth.ts`: `signOut` gọi `clearCache()`; ba nơi không có phiên cũng `clearCache()` trước `router.replace("/")`.
- `AGENTS.md`: thêm quy tắc về bộ nhớ đệm.

## Kết quả gates
- Dev: `tsc` 0 lỗi, `lint` 0 errors/0 warnings.
- QA (Playwright, tài khoản test, làm chậm hoặc chặn mạng; dữ liệu `QA-TEMP 85 *` đã xóa, hồ sơ đã khôi phục về giá trị cũ):
  - Lần đầu mở ba tab tạo đủ bốn khóa `bs.cache.v1.{matches,summary,ledger,profile}:<uid>`.
  - Với mọi yêu cầu Supabase bị làm chậm 2,5 giây: tải lại trang chủ hiện danh sách từ cache sau ~210–230 ms, chuyển sang Sổ thu tiền sau ~120 ms, sang Hồ sơ sau ~105–120 ms (trước đây phải chờ mạng).
  - Thêm một trận mới ở nơi khác rồi tải lại: dữ liệu mới thay thế bản cache.
  - Mạng bị chặn: có cache thì danh sách vẫn hiện, không có banner lỗi; không có cache thì hiện "Không thể tải dữ liệu." như cũ (muộn khoảng 10 giây vì client Supabase tự thử lại, hành vi có sẵn).
  - Sửa tên ở hồ sơ rồi rời đi và quay lại (mạng chậm): ô tên hiện giá trị mới, không quay về bản cũ.
  - Đăng xuất xóa sạch mọi khóa `bs.cache.v1.*`; khóa luôn kèm userId.
  - Không lỗi hydration, không lỗi trang.

## Ghi chú
- Xóa trận ở trang chủ chỉ sửa state, cache cập nhật ở lần tải kế tiếp; nếu quay lại cực nhanh có thể thấy trận đã xóa trong chốc lát.
- Chưa kiểm hai tài khoản khác nhau trên cùng trình duyệt vì chỉ có một tài khoản test; việc cách ly dựa trên khóa theo userId và xóa khi đăng xuất.

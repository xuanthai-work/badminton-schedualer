# TASK-83 — Bỏ xem trước bản đồ, chỉ giữ nút mở Google Maps

- **Ngày**: 2026-11-15
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: đơn giản hóa UI (client) + thu hẹp CSP, xóa mã không dùng

## Bối cảnh & yêu cầu
TASK-82 vẽ bản đồ từ ô OSM nhưng chỉ chạy khi link có tọa độ. Link rút gọn `maps.app.goo.gl/...` (ví dụ Sân Ngọc Vân) dẫn tới trang tìm kiếm theo tên, không có tọa độ trong URL lẫn HTML nên vẫn rơi về iframe Google (thẻ tiêu đề bị cắt). User quyết định bỏ hẳn xem trước bản đồ, chỉ giữ nút mở Google Maps.

## Thay đổi theo file
- `src/components/MapsLinkButton.tsx` (mới): chỉ hiện nút "Mở Google Maps" (`match.openMaps`), chỉ nhận link http(s), mở tab mới với `noopener noreferrer`.
- Xóa `src/components/MapsPreview.tsx` và `src/app/api/link-preview/route.ts` (route gọi Google từ server).
- `src/app/m/[matchId]/page.tsx`, `src/app/dashboard/matches/[matchId]/page.tsx`: dùng `MapsLinkButton`; trang `/m` vẫn ẩn nút khi trận đã chốt.
- `next.config.ts`: CSP bỏ nguồn ô OSM trong `img-src`, `frame-src` còn `'self'`; các nguồn `img-src` khác của Google giữ nguyên.
- `AGENTS.md`: thay dòng mô tả bản đồ bằng quyết định mới.

## Kết quả gates
- Dev: `tsc` 0 lỗi, `lint` 0 errors/0 warnings.
- QA (Playwright, tài khoản test, trận `QA-TEMP 83 *` đã xóa sạch, 0 lỗi trang): trận đang mở có đúng một nút "Mở Google Maps" (cả hai ngôn ngữ), `target=_blank`, `rel` có `noopener noreferrer`, không iframe và không ảnh bản đồ; trận không có link không hiện nút; trận đã chốt không hiện nút nhưng giữ giờ và tên địa điểm; trang chi tiết host có một nút; `/api/link-preview` trả 404; không lỗi CSP; header CSP không còn OSM/maps và `frame-src 'self'`. Link `javascript:` không lưu được vì DB từ chối ngay (lớp bảo vệ có sẵn), nên nhánh lọc scheme trong component chỉ còn là lớp dự phòng.

## Ghi chú
- Khởi động lại dev server nếu thấy CSP cũ (đổi `next.config.ts`).

# TASK-82 — Bản đồ xem trước tự vẽ từ ô OpenStreetMap

- **Ngày**: 2026-11-15
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: UI (client) + CSP, không đổi DB/RPC

## Bối cảnh & yêu cầu
`MapsPreview` nhúng iframe Google (`output=embed`), luôn vẽ thẻ tiêu đề "Xem bản đồ lớn hơn" ở góc; code cũ che nó bằng cách cắt (`-mt-10` trong khung `h-28`) nên bản đồ cụt, lệch tâm và nặng. User chốt: giữ khung `h-28`, giữ màu gốc, và trang thanh toán (trận đã chốt) của người chơi không cần bản đồ.

## Thay đổi theo file
- `src/components/MapsPreview.tsx`: khi có tọa độ (từ `/api/link-preview`) thì ghép lưới 5x3 ô OSM zoom 16 (tính web-mercator), ghim `MapPin` ở tâm, cả khung là link tới Google Maps, tag "Mở Google Maps" và chữ ghi công "© OpenStreetMap"; ô lỗi tải thì `tilesFailed` và rơi xuống nhánh dự phòng (iframe Google nếu có `embedUrl`, og:image, hàng link). Xóa nhánh iframe OpenStreetMap cũ.
- `next.config.ts`: CSP `img-src` thêm `https://tile.openstreetmap.org` (ký tự đại diện `*.tile...` không khớp tên miền trần).
- `src/app/m/[matchId]/page.tsx`: không hiện `MapsPreview` khi `match.status === "closed"` (giữ dòng giờ và tên địa điểm).
- `AGENTS.md`: thêm quyết định kiến trúc về bản đồ vẽ từ ô OSM.

## Kết quả gates
- Dev: `tsc` 0 lỗi, `lint` 0 errors/0 warnings.
- QA (Playwright, tài khoản test, trận `QA-TEMP 82 *` đã xóa sạch, 0 lỗi trang): 15/15 ô OSM tải được, không iframe Google, khung cao đúng 112px, có ghim, "Mở Google Maps" và "© OpenStreetMap"; link `target=_blank` `rel=noopener noreferrer`; không lỗi CSP; không tràn ngang ở 400px; ô phủ kín khung ở độ rộng 534px; chặn mạng tới `tile.openstreetmap.org` thì khung rơi về ảnh og:image (không trống); link không có tọa độ vẫn hiện được; trận đã chốt không hiện bản đồ nhưng giữ giờ và địa điểm; trang chi tiết của host vẫn hiện bản đồ OSM. Ảnh chụp 400px và 900px kiểm bằng mắt: bản đồ liền mạch, ghim ở giữa, không thẻ tiêu đề Google.

## Ghi chú
- Mỗi lần hiển thị bản đồ nạp 15 ô từ máy chủ ô công cộng của OSM (có cache trình duyệt); lượng truy cập của app hiện nhỏ nên hợp chính sách sử dụng. Nếu lưu lượng tăng đáng kể thì cân nhắc nhà cung cấp ô riêng.
- Khi `next.config.ts` đổi, cần khởi động lại dev server để nhận CSP mới (môi trường QA đã nhận).

<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Architecture decisions

> **BẢN NHÁP** do `/setup-dev` khảo sát từ code và README, cần User duyệt. Dòng nào có `(suy đoán, cần user xác nhận)` là phần lý do chưa được tài liệu hóa.
> Quy tắc: task nào tạo quyết định kiến trúc mới thì Dev thêm một dòng vào đây.

- Không có backend tự viết cho luồng chính: UI gọi thẳng Supabase từ client qua singleton `src/lib/supabaseClient.ts` (anon key), nên quyền truy cập phải do RLS và RPC trong Postgres bảo đảm, không do code React.
- Thao tác nghiệp vụ nhạy cảm (xác nhận thanh toán, host thêm/xóa người chơi, đăng ký công khai) đi qua RPC `security definer` (`confirm_guest_payment`, `host_add_guest`, `host_remove_guest`, `get_public_match`...), mã lỗi trả về dạng chuỗi (`match_full`, `duplicate_name`) và UI map sang chuỗi i18n.
- Mô hình dữ liệu phẳng, lấy trận đấu làm trung tâm (không có khái niệm Nhóm, từ TASK-03); người chơi không có tài khoản là "guest" gắn với trận.
- Trang công khai `/m/[matchId]` cho người chơi điểm danh không cần tài khoản; danh tính guest lưu **theo từng trận** ở `localStorage` (`badminton_guest_identities`, map matchId → {id, name, secret}), chỉ ghi sau khi RPC thành công, kèm secret chống mạo danh lưu ở bảng riêng `match_guest_secrets` (RLS bật, không policy, chỉ RPC `security definer` truy cập; không bao giờ để cột bí mật trong bảng cho `anon` `select`). Máy đã nhớ tên thì "Tham gia" đăng ký ngay không hỏi lại; người dùng sửa bằng nút "Không phải tôi". Trang `/me` gom các khoản chưa trả của thiết bị từ danh tính đã lưu (chỉ đọc qua `get_public_match`, không có RPC/DB riêng).
- Tối đa 20 người/trận và tên người chơi (trạng thái `yes`) không được trùng trong cùng trận; ràng buộc phải được enforce ở DB, UI chỉ kiểm trước để báo lỗi sớm.
- Dashboard của host nằm dưới `src/app/dashboard/**`, kiểm tra phiên bằng `supabase.auth.getSession()` rồi `router.replace("/")` nếu chưa đăng nhập, và gọi `ensureUserProfile` (`src/lib/userProfile.ts`).
- Chuỗi giao diện đi qua `useI18n().t("dot.path")` với từ điển `vi` (nguồn chuẩn về shape) và `en` trong `src/lib/i18n/translations.ts`; thêm key phải thêm ở cả hai ngôn ngữ. Mặc định `vi`.
- Thanh toán là chuyển khoản VietQR: mã QR dựng phía client từ `src/lib/banks.ts`; nội dung chuyển khoản chuẩn `BSCHEL <8 ký tự match> <6 ký tự guest>` để webhook đối soát.
- Gạch nợ tự động: app Android (`android-sync-app/`) chỉ nhận thông báo từ gói CAKE và mã `BSCHEL`, rồi gọi `POST /api/webhook/bank-payment`, xác thực bằng `BANK_WEBHOOK_SECRET` (header `x-webhook-secret`) và dùng `SUPABASE_SERVICE_ROLE_KEY` chỉ ở server để vượt RLS; route phải `force-dynamic`; webhook chỉ xác nhận khi trận đã có `expenses` và số tiền nhận ≥ `fee_per_person` làm tròn (cùng cách làm tròn với VietQR).
- Schema/RLS/RPC thay đổi bằng SQL viết tay trong `supabase/` (tên theo slug, idempotent, chạy tay trong Supabase SQL Editor); `supabase/reset-database.sql` là schema đầy đủ và luôn được cập nhật cùng migration. Script cũ chuyển vào `supabase/archive/`.
- Ảnh/tệp người dùng tải lên lưu ở Supabase Storage (ví dụ bucket `court-bills`), ghi theo thư mục tên bằng `auth.uid()`, đọc công khai, giới hạn dung lượng và MIME bằng chính bucket policy.
- CSP và security headers khai báo trong `next.config.ts`; nguồn ngoài mới (maps, ảnh, analytics) phải được thêm vào CSP ở đó (suy đoán, cần user xác nhận: nhiều task fix CSP trước đây).
- UI là PWA dark-theme (neon lime), mobile-first, dùng Tailwind v4 và `lucide-react`; component dùng chung ở `src/components/` (`SelectField`, `DateField`, `TimeField`, `ConfirmProvider`, `ToastProvider`...) thay vì phần tử form thô.
- Phản hồi xúc giác qua `triggerHaptic` (`src/lib/haptics.ts`) sau thao tác thành công (suy đoán, cần user xác nhận).
- Địa điểm của trận chỉ hiện nút mở Google Maps (`MapsLinkButton`), không nhúng hay vẽ bản đồ xem trước (link rút gọn của Google không có tọa độ). Trang trận đã chốt của người chơi không hiện nút này.
- Tải dữ liệu trang: các truy vấn Supabase độc lập chạy song song bằng `Promise.all`, chỉ nối tiếp khi truy vấn sau cần kết quả của truy vấn trước (mỗi vòng gọi mất khoảng 80–100 ms).
- Bộ nhớ đệm "hiện ngay, làm mới nền" (`src/lib/cache.ts`, bộ nhớ + localStorage, khóa kèm userId, xóa khi đăng xuất) cho trang chủ, sổ thu tiền và hồ sơ; chỉ đọc cache trong effect để tránh lệch hydration, và lỗi mạng không ghi đè dữ liệu đang hiện.
- Không dùng `backdrop-filter` cho thẻ nội dung và thanh điều hướng (tốn GPU, giật khi cuộn trên Android tầm trung); `.glass-panel` là nền gần đặc, chỉ lớp phủ modal mới được làm mờ nền.

## Chuẩn UI

- TODO: trỏ sang `PRODUCT.md` và `DESIGN.md` (do skill impeccable sinh) khi có.

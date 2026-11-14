# TASK-75 — Tầng `src/lib/api`, phần 3: hồ sơ, kho sân, tạo/sửa trận, ảnh + quy tắc ESLint

- **Ngày**: 2026-11-15
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: refactor thuần + khóa tầng API bằng ESLint

## Bối cảnh & yêu cầu
Phần cuối của việc đưa lời gọi Supabase vào `src/lib/api/*`. Miền: hồ sơ/ngân hàng/mật khẩu/đăng xuất, kho sân, tạo và sửa trận, tải ảnh đại diện. Sau task này file ngoài `src/lib/**` không được import trực tiếp `supabaseClient`.

## Thay đổi theo file
- Mới `src/lib/api/venues.ts`: `fetchVenues`, `fetchVenueOptions`, `saveVenue`, `deleteVenue`.
- `api/auth.ts`: thêm `getCurrentUser`, `getAccessToken`, `updatePassword`, `signOut`.
- `api/profile.ts`: thêm `fetchProfile`, `updateUsername`, `updateBankInfo`, `updateAvatarUrl`, `isUsernameAvailable`.
- `api/match.ts`: thêm `createMatch`, `updateMatchDetails`.
- `src/lib/types.ts`: `ProfileRow`, `VenueOption`, `Venue`.
- Consumer chuyển sang API: `profile/{useProfile,PersonalInfoSection,BankSection,PasswordSection,BankSyncSection,page}`, `venues/page`, `CreateMatchPanel`, `EditMatchPanel`, `ImageUpload`.
- `eslint.config.mjs`: `no-restricted-imports` cấm `@/lib/supabaseClient` và `**/supabaseClient` cho `src/**`, miễn trừ `src/lib/**`, `src/app/page.tsx`, `src/app/reset-password/page.tsx`.

Hành vi cố ý giữ nguyên (có comment): `fetchVenueOptions` và `fetchUserSummary` bỏ qua lỗi; bước tự thêm host qua `guest_rsvp` khi tạo trận bỏ qua lỗi (`.catch(() => undefined)`).
`src/lib/i18n/index.tsx` và `src/lib/userProfile.ts` không đổi (nằm trong `src/lib`, được miễn trừ).

## Kết quả gates (Dev chạy)
- `npx tsc --noEmit`: 0 errors
- `npm run lint`: 0 errors, 0 warnings
- grep `supabaseClient`: chỉ còn `src/lib/**`, `src/app/page.tsx`, `src/app/reset-password/page.tsx` (QA xác nhận lại)

## QA
- Quy tắc ESLint: QA đưa nội dung import vi phạm qua `eslint --stdin` với tên file `src/app/dashboard/…`: 2 lỗi `no-restricted-imports`; cùng nội dung ở `src/lib/…`: không lỗi.
- Đối chiếu từng dòng: `select`/`order`/`eq`, tên RPC/tham số/bucket giữ nguyên; thông báo lỗi giữ nguyên; các chỗ bỏ qua lỗi vẫn bỏ qua.
- Playwright (tài khoản test; dữ liệu hồ sơ khôi phục về giá trị gốc; sân và trận thử đã xóa; file ảnh đại diện đã xóa khỏi bucket):
  - Hồ sơ: lưu ngân hàng; kiểm quy tắc tên đăng nhập; đổi tên đăng nhập sang tên tạm và lưu; tải ảnh đại diện lên bucket `avatars`; kiểm mật khẩu quá ngắn.
  - Kho sân: thêm, báo trùng, sửa (địa chỉ ghi vào DB).
  - Tạo trận bằng giao diện (ngày 15/11/2026, 19:00–21:00, chọn sân vừa thêm): danh sách sân tải đúng qua `fetchVenueOptions`; trận tạo với đúng tiêu đề/giờ/địa điểm/`location_url`; host tự được thêm vào danh sách người chơi.
  - Sửa trận bằng giao diện (đổi giờ bắt đầu sang 18:00): DB và trang cập nhật.
- Console: chỉ có 2 lỗi HTTP 400, nhiều khả năng từ `/api/link-preview` khi `MapsPreview` nhận URL giả `maps.example.com` của sân thử (suy luận, chưa kiểm riêng).
- Chưa kiểm trên trình duyệt: xóa sân bằng giao diện (dùng API dọn dẹp thay), đổi mật khẩu hợp lệ, đăng xuất, và `getAccessToken` qua nút liên kết app (đã kiểm ở TASK-71, cùng đường gọi).

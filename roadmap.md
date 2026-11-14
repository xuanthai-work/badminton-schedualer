# Roadmap — Clean code (không đổi hành vi)

Nguyên tắc chung cho mọi task bên dưới: **refactor thuần**, không đổi hành vi, UI, SQL hay i18n. Mỗi task chỉ đụng vài file, qua `npx tsc --noEmit` + `npm run lint` (0 errors), và QA đối chiếu diff để chắc không có thay đổi logic.

Hiện trạng khảo sát (2026-11-14): `tsc` sạch, `eslint` 0 error. Vấn đề là cấu trúc:

- 4 page quá lớn: `dashboard/matches/[matchId]/page.tsx` (1129 dòng, 16 `useState`), `m/[matchId]/page.tsx` (887), `dashboard/debts/page.tsx` (875), `dashboard/profile/page.tsx` (712, 17 `useState`).
- Type `PaymentStatus`, `Match`, `Guest`, `Expense` khai báo lặp ở nhiều page.
- `FeeInput` xuất hiện ở hai page, gần như trùng nhưng khác padding (`py-3` vs `py-2.5`), cần thêm prop khi gộp ở TASK-68/70; `toThousands`/`one` là helper cục bộ.
- 47 chỗ gọi `supabase.rpc/.from` rải trong component, chưa có tầng truy cập dữ liệu.
- ESLint đang quét cả `.remember/tmp/` (1 warning ngoài dự án).

| Task | Nội dung | Rủi ro |
| :--- | :------- | :----- |
| TASK-67 | Gom type dùng chung vào `src/lib/types.ts`, thêm `.remember/` vào ignore của ESLint (**PASS 2026-11-14**; hằng số guest để TASK-69) | Thấp |
| TASK-68 | Tách `dashboard/matches/[matchId]/page.tsx`: `ParticipantList`, `FeeInput` ra component; gom state/handler vào hook (**PASS 2026-11-14**) | Trung bình |
| TASK-69 | Tách `m/[matchId]/page.tsx`: `PeopleList`, `ClosedMatchGuestList`, `GuestPayment`, `CopyRow`; hook `useGuestIdentity` (**PASS 2026-11-14**; kèm dùng chung `BillLightbox` và sửa effect `onClose` ở TASK-68) | Trung bình |
| TASK-70 | Tách `dashboard/debts/page.tsx`: `FeeForm`, `FeeInput` (dùng lại component ở TASK-68), helper (**PASS 2026-11-14**; kèm dùng chung `RemoveGuestModal`) | Trung bình |
| TASK-71 | Tách `dashboard/profile/page.tsx` theo từng khối (hồ sơ, ngân hàng, ngôn ngữ...), gom state (**PASS 2026-11-15**) | Trung bình |
| TASK-72 | Sửa lỗi dropdown ngôn ngữ/ngân hàng trang Hồ sơ bị section dưới đè (z-index giảm dần) (**PASS 2026-11-15**) | Thấp |
| TASK-73 | Tầng `src/lib/api`, phần 1: match + guest (tải trận, RSVP, host thêm/xóa người, khóa đăng ký) cho `m/[matchId]` và `dashboard/matches/[matchId]` (**PASS 2026-11-15**) | Cao |
| TASK-74 | Tầng `src/lib/api`, phần 2: ledger + payment (sổ thu tiền, xác nhận thanh toán, settle, xóa trận) cho `dashboard/debts` (**PASS 2026-11-15**) | Cao |
| TASK-75 | Tầng `src/lib/api`, phần 3: profile + venues + auth/dashboard (hồ sơ, ngân hàng, kho sân, danh sách trận) (**PASS 2026-11-15**; `i18n`/`userProfile` nằm trong `src/lib` nên được ESLint miễn trừ, không đổi) | Trung bình |
| TASK-76 | Dọn code chết, import thừa, key i18n không còn dùng (đối chiếu hai ngôn ngữ), khối `{( … )}` thừa ở `PasswordSection` (**PASS 2026-11-15**; khảo sát: 65 key i18n chết, 2 alias `visible`, 5 SVG mẫu; `public/sw.js` chờ User quyết) | Thấp |

Thứ tự bắt buộc: 67 trước (các task sau dùng type/helper chung), 68 trước 70 (dùng chung `FeeInput`). Chỉ một slot nên làm tuần tự: slot nhận task nào thì báo PASS xong mới giao task kế.

## Lỗi phát hiện trong lúc clean code

- Dropdown ngôn ngữ trang Hồ sơ bị thẻ "Sân thường chơi" đè (cả hai `relative z-10`): đã sửa ở TASK-72 (PASS 2026-11-15).

## Thiết kế tầng `src/lib/api` (đề xuất, chờ User duyệt)

Khảo sát 2026-11-15: 23 file import `supabaseClient`. Số lời gọi: 5 bảng (`matches`, `match_guests`, `expenses`, `users`, `venues`), 8 RPC, 5 chỗ Storage, 4 kênh realtime, 11 lần `auth.getSession()`.

Lặp rõ nhất: `settle_match` ×2, `confirm_guest_payment` ×2, `host_remove_guest` ×2, `matches.delete` ×2, `get_public_match` ×2, và cùng một đoạn "getSession, chưa đăng nhập thì chuyển về `/`" ở 6 page.

Đề xuất quy ước:
- Hàm API **ném lỗi** (như code đang `throw new Error(error.message)`), không trả `{ data, error }`; message giữ nguyên để `includes("match_full")`... vẫn chạy. Chỗ hiện đang `throw` nguyên object lỗi Supabase thì ném đúng object đó.
- Map dòng DB sang kiểu camelCase **ngay trong hàm API**, kiểu nằm ở `src/lib/types.ts`.
- File theo miền: `match.ts`, `guest.ts`, `expense.ts`, `ledger.ts`, `venues.ts`, `profile.ts`, `storage.ts`, `realtime.ts`, `auth.ts` (chỉ `getSessionUser()`).
- Realtime: một helper `subscribeToTables(prefix, specs, onChange)` trả hàm hủy đăng ký.
- Không đổi: tên bảng/RPC/cột, thứ tự query, thông báo lỗi, tên kênh. Trang đăng nhập và `reset-password` **không** đưa vào (luồng auth nhiều nhánh UI).

Chia task:
- TASK-73: match, guest, settle, bill storage, realtime helper, `getSessionUser`; đổi `useMatchDetail`, `matches/[matchId]/page`, `usePublicMatch`, `m/[matchId]/page`, `m/[matchId]/layout`.
- TASK-74: ledger, danh sách trận + xóa trận; đổi `useLedger`, `debts/page`, `FeeForm` (dùng lại `settleMatch`), `dashboard/page`.
- TASK-75: users/venues/storage ảnh; đổi `profile/*`, `venues/page`, `CreateMatchPanel`, `EditMatchPanel`, `ImageUpload`, `i18n`, `userProfile`; thêm quy tắc ESLint cấm import `supabaseClient` ngoài `src/lib/**` (kèm ngoại lệ cho trang auth).

Kiểm thử: bộ script Playwright đã dùng ở TASK-68/69/70/71 chạy lại làm hồi quy sau mỗi task.

## Còn tồn sau chuỗi clean code (chờ User quyết)

- `public/sw.js`: service worker của Web Push (đã gỡ ở TASK-02), không còn nơi đăng ký; có thể xóa.
- `ImageUpload.tsx`: lỗi tải ảnh còn chuỗi tiếng Việt cứng (bản tiếng Anh vẫn hiện tiếng Việt); User chưa cần sửa.


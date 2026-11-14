# TASK-76 — Clean Code: dọn code và tài nguyên chết

- **Ngày**: 2026-11-15
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: dọn dẹp, không đổi hành vi hay giao diện (task cuối của chuỗi clean code TASK-67 → 76)

## Bối cảnh & yêu cầu
Dọn phần chết còn sót sau các lần tách. QA khảo sát trước bằng script quét toàn bộ `src/`: 65 key i18n không còn dùng (từ điển `vi` và `en` khớp 347/347), 2 alias `visible`, khối `{( … )}` thừa ở `PasswordSection`, 5 tệp SVG mẫu của `create-next-app` không được tham chiếu.

## Thay đổi theo file
- `src/lib/i18n/translations.ts`: xóa 65 key ở cả `vi` và `en` (còn 282/282, không lệch).
- `src/app/dashboard/page.tsx`, `src/app/dashboard/debts/page.tsx`: bỏ alias `const visible = …`.
- `src/app/dashboard/profile/PasswordSection.tsx`: bỏ khối bọc `{( … )}` và comment cũ về Google OAuth.
- Xóa `public/file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`.

## Kết quả gates (Dev chạy)
- `npx tsc --noEmit`: 0 errors; `npm run lint`: 0 errors, 0 warnings.
- Đếm key: `vi` 282, `en` 282, không key lệch; 0 tham chiếu tới 65 key đã xóa.

## QA
- Chạy lại script kiểm kê: 282/282, 0 key không dùng, không key đang dùng nào bị mất.
- Diff `-w`: chỉ có các thay đổi nêu trên.
- Playwright (tài khoản test, 2 trận tạm đã xóa, ngôn ngữ khôi phục `vi`, 0 lỗi console): quét văn bản hiển thị của dashboard, modal tạo trận, sổ thu tiền, chi tiết trận (mở/đã chốt, có mở modal thêm người), hồ sơ, kho sân, và trang công khai `/m/...` (mở/đã chốt, có mở hộp nhập tên) ở cả tiếng Việt và tiếng Anh: không trang nào lộ chuỗi khóa thô.

## Ghi chú
- Gemini đã tick các ô checkbox trong phần Acceptance Criteria của slot (phần đặc tả); không ảnh hưởng kết quả.
- Không xóa `public/sw.js`: đây là service worker cho Web Push, tính năng đã gỡ ở TASK-02, và không còn nơi nào đăng ký nó. Chờ User quyết.
- Còn tồn: `ImageUpload.tsx` hiển thị lỗi tiếng Việt cứng cho cả bản tiếng Anh (đã có key `upload.errOnlyImages`); User quyết định chưa sửa vì ít dùng tiếng Anh.

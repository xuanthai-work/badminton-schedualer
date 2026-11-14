# TASK-77 — Xóa service worker Web Push và tooling workflow cũ

- **Ngày**: 2026-11-15
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: xóa tài nguyên không dùng, không đổi hành vi ứng dụng

## Bối cảnh & yêu cầu
User yêu cầu xóa `public/sw.js` (service worker của Web Push, tính năng đã gỡ ở TASK-02, không còn nơi nào đăng ký) và tooling workflow OpenCode cũ (`scripts/watch-and-inject.ps1` cùng script `watch:task`; script khớp chuỗi `status: APPROVED` trong slot nên dễ kích hoạt nhầm).

## Thay đổi theo file
- Xóa `public/sw.js`, `scripts/watch-and-inject.ps1`.
- `package.json`: bỏ `"watch:task"` và dấu phẩy thừa sau `"lint"`; còn các script `dev`, `build`, `start`, `lint`.
- Giữ nguyên `scripts/test-webhook.ps1` (công cụ thử webhook thanh toán) và các thư mục hook của skill impeccable (`.codex`, `.cursor`, `.grok`, `.impeccable`).

## Kết quả gates (Dev chạy)
- `package.json` parse JSON: OK; `npx tsc --noEmit`: 0 lỗi; `npm run lint`: 0 lỗi, 0 cảnh báo.

## QA
- `git status`: chỉ `package.json`, `public/sw.js`, `scripts/watch-and-inject.ps1`; `package.json` parse hợp lệ, scripts còn `dev/build/start/lint`.
- Grep toàn repo (trừ `node_modules`, `.next`, `.git`, `docs/`, `.remember`): không còn tham chiếu `watch:task`, `watch-and-inject`, `sw.js` trong mã hay cấu hình.
- Playwright (tài khoản test, không ghi dữ liệu): đăng nhập, tải dashboard, sổ thu tiền, hồ sơ, kho sân đều bình thường; 0 request tới `sw.js`, 0 service worker đang đăng ký, 0 lỗi console. `GET /sw.js` trả 404.

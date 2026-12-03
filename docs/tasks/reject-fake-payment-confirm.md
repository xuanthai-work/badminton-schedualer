# TASK-89: Chống xác nhận thanh toán giả

- Ngày nghiệm thu: 2026-12-03
- Dev: Gemini
- Kết luận: **PASS**

## Bối cảnh & yêu cầu

- App Android không lọc app nguồn và còn nhận mã cũ `"BS "`: tin nhắn chat chứa mã cũng được gửi lên webhook.
- Webhook không so số tiền: đúng mã là `confirmed`.
- User quyết định: chỉ nhận thông báo từ CAKE; thiếu hoặc không đọc được số tiền thì không xác nhận, Host tự xác nhận trên web. Không đổi database.

## Thay đổi theo file

- `android-sync-app/.../BankNotificationListenerService.kt`: thoát sớm nếu gói không phải `xyz.be.cake` / `vn.cake.banking`; chỉ nhận `BSCHEL`; xóa `BS_MARKER`, `TEST_PACKAGE`, `bankLabelFor`.
- `src/app/api/webhook/bank-payment/route.ts`: sau nhánh idempotent, đọc `expenses.fee_per_person`; chưa chốt trả 409; thiếu / sai / nhỏ hơn mức làm tròn trả 422; không ghi database trong hai trường hợp này.
- `AGENTS.md`: cập nhật quyết định kiến trúc về gạch nợ tự động.

## Kết quả gates

- `npx tsc --noEmit`: pass (Dev).
- `npm run lint`: 0 errors (Dev).
- Android `assembleDebug`: BUILD SUCCESSFUL (QA, Gradle 8.7 từ cache).
- Chưa test runtime: webhook qua HTTP và app trên máy thật.

## Ghi chú còn lại

- KDoc của `parseAmount` ("a missing amount never blocks reconciliation") đã cũ: số tiền 0 nay bị webhook từ chối. Sửa cùng task giảm tải app.
- Nút giả lập gửi 10.000đ nên bị từ chối nếu khoản phải trả của mã mẫu lớn hơn.

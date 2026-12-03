# TASK-90: Giảm tải app Android BSche Bank Sync

- Ngày nghiệm thu: 2026-12-03
- Dev: Gemini
- Kết luận: **PASS**

## Bối cảnh & yêu cầu

App toggle lại listener ở mỗi lần mở, chạy chồng nhiều lượt gửi webhook, ghi SQLite trên main thread, và `BootReceiver` gửi mạng trong `goAsync()`.

## Thay đổi theo file

- `BankNotificationListenerService.kt`: cờ `isConnected`; một consumer duy nhất trên `Channel.CONFLATED`; thử lại giãn dần 30s đến tối đa 15p; dừng lượt khi mất mạng; ghi DB trên `Dispatchers.IO`; dọn dữ liệu cũ mỗi 24h.
- `MainActivity.kt`: không toggle component khi listener đang kết nối.
- `BootReceiver.kt`: chỉ gọi `requestRebind`.

## Kết quả gates

- Android `assembleDebug`: BUILD SUCCESSFUL (Dev).
- Không đổi TypeScript.
- Chưa test runtime trên máy: mất mạng, thử lại, khởi động lại máy.

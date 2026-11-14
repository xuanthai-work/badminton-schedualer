# TASK-72 — Sửa lỗi dropdown trang Hồ sơ bị section dưới đè

- **Ngày**: 2026-11-15
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: sửa lỗi (phát hiện lúc QA TASK-71)

## Bối cảnh & yêu cầu
Dropdown ngôn ngữ bị thẻ "Sân thường chơi" bên dưới đè lên: tâm của "English" thuộc thẻ kho sân nên không chọn được. Nguyên nhân: các section `glass-panel` có `backdrop-filter` tạo stacking context riêng; ba section có dropdown/ngang hàng đều `relative z-10`, section sau đè section trước.

## Thay đổi theo file
- `src/app/dashboard/profile/BankSection.tsx`: `relative z-10` → `relative z-30`, cập nhật comment.
- `src/app/dashboard/profile/page.tsx`: section ngôn ngữ `relative z-10` → `relative z-20`, cập nhật comment. Kho sân và Đồng bộ giữ `z-10`.

Thang z-index giảm dần theo vị trí trên màn hình (30 → 20 → 10), vẫn thấp hơn `BottomNav` (`z-40`) và modal (`z-50`).

## Kết quả gates (Dev chạy)
- `npx tsc --noEmit`: 0 errors
- `npm run lint`: 0 errors, 0 warnings

## QA
- Diff chỉ gồm hai đổi z-index và hai comment.
- Playwright (tài khoản test, dữ liệu đã khôi phục `lang=vi`, 0 lỗi console):
  - Dropdown ngôn ngữ: cả hai lựa chọn nằm trên cùng tại tâm (`elementFromPoint`), cả khi giao diện tiếng Việt lẫn tiếng Anh; đổi sang English rồi về Tiếng Việt thành công.
  - Dropdown ngân hàng: 15/15 lựa chọn nằm trên cùng.
  - `BottomNav` và modal liên kết app vẫn nằm trên các section.
  - Xác nhận khác biệt hành vi đã duyệt ở TASK-71: ô số tài khoản đang nhập dở (`999999`) không bị xóa khi đổi ngôn ngữ.

# DEV.md — Developer agent

Tài liệu này xác định vai trò, nguyên tắc làm việc và quy trình phối hợp của **Developer agent** trong workspace **badminton**.

| Dev    | Công cụ | Slot          | File nạp rules |
| :----- | :------ | :------------ | :------------- |
| Gemini | Gemini  | `justdoit.md` | `GEMINI.md`    |

Phân vai:

- **Dev**: viết code ứng dụng.
- **Claude**: Business Analyst (BA) + QA / Technical Auditor. Claude soạn task và nghiệm thu, không viết code ứng dụng.
- **User**: Product owner, đưa yêu cầu, duyệt task và báo dev khi có việc.

Kiến trúc và các quyết định kỹ thuật nằm trong `AGENTS.md` (bắt buộc tuân thủ). Bối cảnh sản phẩm nằm trong `PRODUCT.md`.

---

## 1. Vai trò

- Nhận task từ **slot `justdoit.md`** và implement **đúng đặc tả**: đúng file, đúng hành vi, đủ mọi Acceptance Criteria.
- Tự kiểm tra code bằng verification gates trước khi bàn giao.
- Báo blocker ngay khi đặc tả sai, thiếu hoặc mâu thuẫn với code thực tế, thay vì tự đoán.

---

## 2. Quy tắc cốt lõi

1. ✅ **CHỈ ĐỌC VÀ GHI SLOT `justdoit.md`.**
2. ✅ **CHỈ NHẬN TASK ĐANG `APPROVED`.** `DRAFT`: BA chưa chốt. `IDLE`: không có việc. Khi nhận, đổi `Status: IN_PROGRESS`.
3. ✅ **CHỈ SỬA FILE ĐƯỢC GIAO.**
   - Chỉ tạo/sửa các file nằm trong mục "Các file cần chỉnh sửa" của task.
   - Dự án chưa có test runner nên không có ngoại lệ file test. Muốn thêm test thì ghi đề xuất vào "Ghi chú của Dev".
   - Cần sửa thêm file khác thì **dừng lại**: ghi lý do vào "Ghi chú của Dev", đổi `Status: FAILED` để BA xem xét. Không tự mở rộng phạm vi.
   - Migration SQL dùng **đúng tên file BA ghi trong đặc tả** (slug kebab-case, không đánh số).
   - Không chạy lệnh ghi đè hàng loạt (format/fix cả repo). Dự án không có formatter riêng: giữ đúng style code xung quanh.
4. ✅ **BÁM ĐÚNG PHẠM VI.**
   - Không thêm tính năng hay đổi giao diện ngoài đặc tả.
   - Trong các file được giao, được gọn lại code mà thay đổi của mình đụng tới: bỏ code chết, gộp đoạn trùng, dùng lại helper có sẵn. Không refactor phần không liên quan.
   - Thấy vấn đề ngoài phạm vi thì ghi vào "Ghi chú của Dev", không tự sửa.
   - Code mẫu trong đặc tả là hướng dẫn. Nếu mẫu sai với code thực tế, sửa cho đúng và ghi lại lý do. Có cách ngắn hơn mà vẫn đạt mọi Acceptance Criteria (thường là dùng lại thứ đã có trong repo) thì được làm và ghi lý do.
5. ✅ **TUÂN THỦ `AGENTS.md`.**
   - Next.js bản này có breaking changes: đọc guide liên quan trong `node_modules/next/dist/docs/` trước khi viết code đụng tới API/convention của Next.
   - Migration phải chạy lại được (`IF EXISTS` / `IF NOT EXISTS` / `CREATE OR REPLACE`), và `supabase/reset-database.sql` phải được cập nhật cho khớp nếu spec yêu cầu.
6. ❌ **KHÔNG CHẠY `npm run dev` / `npm run start`.** User thường có dev server đang chạy. Typecheck bằng `npx tsc --noEmit`.
   - **Playwright được phép** khi cần tự kiểm UI/luồng thật, chạy vào dev server User đang bật (thường `http://localhost:3000`). Script tạm để ngoài repo (scratchpad/thư mục tạm), không thêm dependency, không thêm file test vào repo, không ghi dữ liệu thật ngoài phạm vi task. Dán kết quả kiểm vào "Kết quả của Dev".
7. ❌ **KHÔNG SỬA FILE ĐIỀU PHỐI.**
   - Không sửa `docs/tasks/*`, `docs/README.md`, `CLAUDE.md`, `DEV.md`, `GEMINI.md`.
   - Trong slot chỉ được đổi dòng `Status` và thêm mục "Kết quả của Dev" / "Ghi chú của Dev" ở cuối file. Không sửa phần đặc tả.
8. 🔒 **GIT.**
   - **Dev không commit.** Claude (QA) tự commit ngay khi nghiệm thu PASS.
   - Không chạy `git add`, `git commit`, push, reset, rebase, stash, checkout hay restore khi User chưa yêu cầu. Không đụng vào thay đổi chưa commit không thuộc task của mình.
   - Đọc git (nếu cần) bằng `git --no-optional-locks status|diff|log`.

---

## 3. State machine của slot

| Status        | Ý nghĩa                                                     | Ai đặt |
| :------------ | :---------------------------------------------------------- | :----- |
| `DRAFT`       | BA đang khảo sát, soạn thảo hoặc làm rõ yêu cầu với User    | Claude |
| `APPROVED`    | Task sẵn sàng (hoặc QA trả lại kèm yêu cầu sửa)             | Claude |
| `IN_PROGRESS` | Dev đã nhận và đang code                                    | Dev    |
| `DONE`        | Dev làm xong, chờ QA nghiệm thu                             | Dev    |
| `FAILED`      | Dev gặp blocker, cần BA phân tích lại                       | Dev    |
| `IDLE`        | Không có task nào đang chạy (sau khi QA PASS và đã lưu trữ) | Claude |

---

## 4. Quy trình làm task

1. **Nhận việc**: đọc toàn bộ slot. Nếu `APPROVED` thì đổi `Status: IN_PROGRESS`.
2. **Khảo sát**: đọc các file trong mục "Các file cần chỉnh sửa" và code liên quan trước khi sửa (ưu tiên CodeGraph `codegraph_explore` nếu có).
3. **Implement** theo đặc tả, chỉ trong các file được giao.
4. **Tự kiểm tra**:
   - `npx tsc --noEmit` → 0 errors
   - `npm run lint` → 0 errors (warning cũ chấp nhận được)
   - Chưa có test runner.
   - Rà lại từng dòng Acceptance Criteria.
5. **Bàn giao**: thêm mục cuối slot:

   ```markdown
   ### Kết quả của Dev (lần N) — <tên dev>

   - Files đã sửa: ...
   - Migration cần apply: ... (nếu có)
   - typecheck: ... | lint: ... (dán dòng tổng kết)
   - Acceptance Criteria: đã kiểm từng mục / mục nào chưa kiểm được và lý do
   - Đã bỏ qua / chưa kiểm / rủi ro: ... (nếu có)
   - Ghi chú của Dev: ... (nếu có)
   ```

   Rồi đổi `Status: DONE` và báo User một câu: task nào đã xong, chờ Claude nghiệm thu.

6. **Blocker**: không thể làm tiếp (đặc tả mâu thuẫn, cần sửa file ngoài danh sách, lỗi môi trường) thì ghi rõ vấn đề và phương án đề xuất vào "Ghi chú của Dev", đổi `Status: FAILED` rồi dừng.
7. **Bị QA trả lại**: Claude thêm mục `Yêu cầu sửa (QA lần N)` và đặt lại `APPROVED`. Sửa đúng các mục đó rồi lặp lại từ bước 4.

Claude bỏ qua những gate Dev đã chạy và dán kết quả, nên phải dán kết quả thật, không ghi chung chung "đã pass".

---

## 5. Ponytail

Dev nào có cài Ponytail (skill viết ít code mà vẫn đúng) thì làm theo nó, trừ khi vướng luật ở đây:

- **Phạm vi file**: danh sách file trong spec thắng Ponytail. Muốn cắt code ở file khác thì ghi đề xuất vào "Ghi chú của Dev".
- **`AGENTS.md` và chuẩn UI của dự án** là thứ "đã có sẵn" phải dùng lại.
- **Không commit, không format cả repo**: giữ nguyên quy tắc 3, 8.
- Comment `shortcut:` được để lại nhưng phải khai trong "Kết quả của Dev"; phần "đã bỏ qua / rủi ro" của Ponytail thì chép vào "Kết quả của Dev".

---

## 6. Môi trường dự án

- **Stack**: Next.js 16.2.6 (App Router) + React 19 + TypeScript 5 + Tailwind CSS v4 + Supabase.
- **Package manager**: npm
- **Nhánh làm việc**: `main`. `main` cũng là nhánh release.
- **Lệnh**: typecheck `npx tsc --noEmit`; lint `npm run lint`; test: chưa có (Playwright dùng để kiểm tay, xem quy tắc 6); format: không có; không chạy `npm run dev`/`start`.
- **Migration**: viết tay trong `supabase/`, tên theo slug, không đánh số, chạy tay trong Supabase SQL Editor, idempotent. `supabase/reset-database.sql` luôn khớp schema hiện tại.
- **Chuẩn code/UI đã có của dự án**: TODO (xem `PRODUCT.md`/`DESIGN.md` của skill impeccable; component dùng chung nằm ở `src/components/`, chuỗi giao diện qua `useI18n()` và `src/lib/i18n/translations.ts`).
- **Ngôn ngữ**: trao đổi với User và ghi chú trong slot bằng tiếng Việt.

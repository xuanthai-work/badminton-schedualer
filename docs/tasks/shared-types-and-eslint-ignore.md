# TASK-67 — Clean Code: Gom type dùng chung & loại `.remember/` khỏi ESLint

- **Ngày**: 2026-11-14
- **Dev**: Gemini
- **QA**: Claude — **PASS**
- **Loại**: refactor thuần, không đổi hành vi (task đầu của chuỗi clean code trong `roadmap.md`)

## Bối cảnh & yêu cầu
Hai page `dashboard/matches/[matchId]` và `m/[matchId]` khai báo lặp `PaymentStatus`, `Expense` và các type `Guest`/`Match` gần giống nhau. ESLint quét cả `.remember/` (ngoài dự án) và báo 1 warning.

## Thay đổi theo file
- `src/lib/types.ts` (mới): export `PaymentStatus`, `MatchGuest`, `MatchBase`, `MatchExpense`.
- `src/app/dashboard/matches/[matchId]/page.tsx`: bỏ type cục bộ, import từ `@/lib/types`; alias `Guest`, `Match = MatchBase & { createdBy }`, `Expense`.
- `src/app/m/[matchId]/page.tsx`: bỏ type cục bộ, import và alias `PublicMatch`, `PublicGuest`, `Expense`; giữ `Payee`, `PublicData`.
- `eslint.config.mjs`: thêm `.remember/**` vào `globalIgnores`.

## Kết quả gates (Dev chạy)
- `npx tsc --noEmit`: 0 errors
- `npm run lint`: 0 errors, 0 warnings

## Ghi chú
`FeeInput` (khác padding giữa hai page), `IDENTITY_KEY`, `toThousands` cố ý để lại cho TASK-68/69/70.

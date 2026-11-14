import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: [
      "src/lib/**",
      "src/app/page.tsx",
      "src/app/reset-password/page.tsx",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@/lib/supabaseClient",
              message:
                "Không gọi thẳng Supabase ngoài src/lib: dùng các hàm trong src/lib/api/*.",
            },
          ],
          patterns: [
            {
              group: ["**/supabaseClient"],
              message:
                "Không gọi thẳng Supabase ngoài src/lib: dùng các hàm trong src/lib/api/*.",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".remember/**",
  ]),
]);

export default eslintConfig;

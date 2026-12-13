import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["app/**/*.tsx"],
    // The existing calculator and Flask forms initialize on full document loads.
    rules: { "@next/next/no-html-link-for-pages": "off" },
  },
  {
    files: ["app/layout.tsx", "app/login-form.tsx", "app/workspace-shell.tsx", "app/calculator-form.tsx", "app/estimates/page.tsx"],
    // Flask serves the shared styles for both frontends.
    rules: { "@next/next/no-css-tags": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;

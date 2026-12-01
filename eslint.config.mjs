import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // DEV_OS method files: the engine checks them, and a product task does not change them.
    "scripts/devos/**",
    "scripts/guards/**",
    "devos/**",
    ".devos/**",
    ".cursor/**",
  ]),
]);

export default eslintConfig;

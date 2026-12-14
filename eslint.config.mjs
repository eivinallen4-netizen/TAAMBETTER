import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/",
    "out/",
    "build/",
    "next-env.d.ts",
    // Not app code: a local repo copy, Claude skills and one-off print scripts.
    ".publish-name-fix/",
    ".claude/",
    "business-cards/",
  ]),
]);

export default eslintConfig;

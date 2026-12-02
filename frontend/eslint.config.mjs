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
    // Vendored third-party code (React Bits registry, shadcn/ui generated files).
    "src/components/reactbits/**",
    "src/components/ui/**",
    "src/hooks/use-mobile.ts",
    // MediaPipe WASM runtime copied in by scripts/copy-mediapipe.mjs.
    "public/mediapipe/**",
  ]),
]);

export default eslintConfig;

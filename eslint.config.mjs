import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["public/film/*.js"],
    languageOptions: { globals: {
      WN: "readonly", SH: "readonly", FULL_VERT: "readonly",
      Film: "readonly", Story: "readonly", Short: "readonly",
    } },
    rules: { "no-undef": "error" },
  },
  // The classic WebGL scripts share globals. Their use() binds a shader program.
  { files: ["public/film/engine.js"], rules: { "react-hooks/rules-of-hooks": "off" } },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".browsers/**",
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    // ORBIT pages load as full documents on purpose: the offline worker serves whole pages, and the browser animates between them.
    files: ["src/app/orbit/**", "src/components/Orbit.tsx"],
    rules: { "@next/next/no-html-link-for-pages": "off" },
  },
]);

export default eslintConfig;

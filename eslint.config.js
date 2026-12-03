import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

const UI_ONLY = "packages/core must stay UI-agnostic.";
const RUNTIME_ONLY = "This code must run in any JS runtime, not only Node.";
const SERVER_ONLY = "apps/api runs in Cloudflare Workers, not in a browser.";

const restrict = (names, message) => names.map((name) => ({ name, message }));
const UI_NAMES = ["document", "window", "localStorage"];
const NODE_NAMES = ["process", "Buffer", "require", "__dirname", "__filename"];

const UI_GLOBALS = restrict(UI_NAMES, UI_ONLY);
const NODE_GLOBALS = restrict(NODE_NAMES, RUNTIME_ONLY);

export default defineConfig(
  globalIgnores([
    "prototype/**",
    "**/dist/**",
    "**/coverage/**",
    "**/.wrangler/**",
    "**/.pnpm-store/**",
    ".claude/**",
    "**/playwright-report/**",
    "**/test-results/**",
    "apps/api/worker-configuration.d.ts",
  ]),
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: [
            "packages/core/vitest.config.ts",
            "apps/api/vitest.config.ts",
            "apps/web/vite.config.ts",
            "apps/web/vitest.config.ts",
            "apps/web/playwright.config.ts",
            "apps/web/playwright.live.config.ts",
          ],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ["**/*.js", "**/*.mjs", "**/*.cjs"],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ["packages/core/**"],
    rules: {
      "no-restricted-globals": ["error", ...UI_GLOBALS],
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "react", message: "packages/core must stay UI-agnostic." },
            { name: "react-dom", message: "packages/core must stay UI-agnostic." },
          ],
          patterns: [
            { group: ["react/*", "react-dom/*"], message: "packages/core must stay UI-agnostic." },
          ],
        },
      ],
      "no-restricted-properties": [
        "error",
        {
          object: "globalThis",
          property: "document",
          message: "packages/core must stay UI-agnostic.",
        },
        {
          object: "globalThis",
          property: "window",
          message: "packages/core must stay UI-agnostic.",
        },
        {
          object: "globalThis",
          property: "localStorage",
          message: "packages/core must stay UI-agnostic.",
        },
      ],
    },
  },
  {
    files: ["packages/core/src/**"],
    rules: {
      "no-restricted-globals": ["error", ...UI_GLOBALS, ...NODE_GLOBALS],
    },
  },
  {
    files: ["apps/api/src/**"],
    rules: {
      "no-console": "error",
      "no-restricted-globals": [
        "error",
        ...restrict(UI_NAMES, SERVER_ONLY),
        ...restrict(NODE_NAMES, RUNTIME_ONLY),
      ],
    },
  },
  {
    files: ["apps/web/src/**/*.{ts,tsx}", "apps/web/test/**/*.{ts,tsx}"],
    extends: [reactHooks.configs.flat["recommended-latest"]],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    files: ["apps/web/e2e/**/*.ts", "apps/web/playwright*.config.ts"],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
    },
    rules: {
      "no-empty-pattern": ["error", { allowObjectPatternsAsParameters: true }],
    },
  },
  prettier,
);

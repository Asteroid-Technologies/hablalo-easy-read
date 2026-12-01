import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

const UI_ONLY = "packages/core must stay UI-agnostic.";
const RUNTIME_ONLY = "packages/core/src must run in any JS runtime, not only Node.";

const UI_GLOBALS = ["document", "window", "localStorage"].map((name) => ({
  name,
  message: UI_ONLY,
}));

const NODE_GLOBALS = ["process", "Buffer", "require", "__dirname", "__filename"].map((name) => ({
  name,
  message: RUNTIME_ONLY,
}));

export default defineConfig(
  globalIgnores(["prototype/**", "**/dist/**", "**/coverage/**", "**/.wrangler/**", ".claude/**"]),
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: ["packages/core/vitest.config.ts"],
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
  prettier,
);

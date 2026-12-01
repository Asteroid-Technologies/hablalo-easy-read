import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores(["prototype/**", "**/dist/**", "**/coverage/**", "**/.wrangler/**", ".claude/**"]),
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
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
      "no-restricted-globals": [
        "error",
        { name: "document", message: "packages/core must stay UI-agnostic." },
        { name: "window", message: "packages/core must stay UI-agnostic." },
        { name: "localStorage", message: "packages/core must stay UI-agnostic." },
      ],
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
  prettier,
);

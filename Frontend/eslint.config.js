import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";

export default [
  { ignores: ["dist", "playwright-report", "test-results"] },
  {
    files: ["**/*.{js,jsx,mjs}"],
    languageOptions: { globals: globals.browser, parserOptions: { ecmaFeatures: { jsx: true }, sourceType: "module" } },
    plugins: { "react-hooks": reactHooks },
    rules: { ...js.configs.recommended.rules, ...reactHooks.configs.recommended.rules, "no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }] },
  },
  { files: ["scripts/**", "e2e/**", "test/**", "*.config.js"], languageOptions: { globals: globals.node } },
  { files: ["e2e/**"], rules: { "react-hooks/rules-of-hooks": "off" } },
];

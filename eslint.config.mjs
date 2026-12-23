import ts from "typescript-eslint";
import js from "@eslint/js";
const globals = (names) =>
  Object.fromEntries(names.split(" ").map((k) => [k, "readonly"]));
export default [
  {
    ignores: [
      "node_modules/**",
      ".build/**",
      "dist/**",
      "private/**",
      "screens/**",
    ],
  },
  js.configs.recommended,
  ...ts.configs.recommended,
  {
    files: ["**/*.mjs"],
    languageOptions: {
      globals: globals(
        "URL process console setTimeout clearTimeout document innerWidth",
      ),
    },
  },
  {
    files: ["src/site.js"],
    languageOptions: {
      globals: globals(
        "window document matchMedia innerHeight scrollY location",
      ),
    },
  },
];

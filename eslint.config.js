import ts from "typescript-eslint";
import parser from "vue-eslint-parser";
const rules = {
  "no-debugger": "error",
  "no-duplicate-imports": "error",
  "no-dupe-keys": "error",
  "no-constant-condition": "error",
  "no-unreachable": "error",
  "no-self-assign": "error",
  "no-unsafe-finally": "error",
  eqeqeq: ["error", "always", { null: "ignore" }],
};
export default [
  { ignores: ["dist/**", "test-results/**"] },
  { files: ["js/**/*.js", "src/**/*.ts", "tests/**/*.ts"], rules },
  {
    files: ["src/**/*.ts", "tests/**/*.ts"],
    languageOptions: { parser: ts.parser },
    rules: { "@typescript-eslint/no-explicit-any": "error" },
    plugins: { "@typescript-eslint": ts.plugin },
  },
  {
    files: ["src/**/*.vue"],
    languageOptions: { parser, parserOptions: { parser: ts.parser } },
    rules,
  },
];

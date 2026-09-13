import js from "@eslint/js";

export default [
  {
    ignores: ["dist/**", "build/**", "node_modules/**"],
  },
  js.configs.recommended,
  {
    rules: {
      "semi": ["error", "always"],
      "no-console": "off",
      "no-unused-vars": "warn"
    }
  }
];

import js from "@eslint/js";
import globals from "globals";

export default [
    {
        ignores: ["dist/**", "build/**", "node_modules/**"],
    },
    js.configs.recommended,
    {
        languageOptions: {
            globals: {
                ...globals.browser,
                Lenis: "readonly"
            }
        },
        rules: {
            "semi": ["error", "always"],
            "no-console": "off",
            "no-unused-vars": "warn",
            "no-empty": "warn",
            "no-useless-escape": "off"
        }
    }
];

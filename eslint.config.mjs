import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  globalIgnores(["dist/**"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [js.configs.recommended, ...tseslint.configs.recommended, reactHooks.configs.flat.recommended],
    languageOptions: { globals: globals.browser },
  },
  {
    // Browser and native features go through src/platform (Lite 03): screens never call them directly.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/platform/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: "MemberExpression[object.name='navigator'][property.name=/^(share|canShare|vibrate)$/]", message: "Pakai ~/platform." },
        { selector: "CallExpression[callee.name=/^signIn(WithPopup|WithRedirect)$/]", message: "Pakai ~/platform." },
      ],
      "no-restricted-imports": ["error", { paths: [{ name: "firebase/auth", message: "Pakai ~/platform." }] }],
    },
  },
]);

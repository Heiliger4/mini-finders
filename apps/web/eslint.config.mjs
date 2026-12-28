import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // The browser's own dropdown looks out of place: use Select or SelectField from components/ui.
    rules: {
      "no-restricted-syntax": ["error", { selector: "JSXOpeningElement[name.name='select']", message: "Use Select (components/ui/input) or SelectField (components/ui/custom-select), not the browser's <select>." }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;

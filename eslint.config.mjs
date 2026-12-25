import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

// Native flat config from eslint-config-next 16. The old FlatCompat
// bridge crashes (circular-structure JSON error) and ESLint 10
// breaks eslint-plugin-react (getFilename removed), so ESLint is
// pinned to ^9.39.5 in package.json.
const eslintConfig = [
  {
    ignores: [".next/", "next-env.d.ts", "node_modules/"],
  },
  ...nextVitals,
  ...nextTypescript,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", ignoreRestSiblings: true },
      ],
    },
  },
];

export default eslintConfig;

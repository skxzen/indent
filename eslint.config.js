import ts from "typescript-eslint";
export default [
  ...ts.configs.recommended,
  { ignores: ["**/public/**", "**/dist*/**", "**/target/**"] },
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_" },
      ],
    },
  },
];

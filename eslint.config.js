import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import prettier from 'eslint-config-prettier'
import { noGeneratedText } from './tools/eslint/no-generated-text.js'
import { noNondeterminism } from './tools/eslint/no-nondeterminism.js'

export default tseslint.config(
  {
    ignores: [
      'dist',
      'node_modules',
      'assets/generated',
      'public/assets',
      '.agents',
      '.taste-skill',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    // Prompt templates and their block library. Generated art may never be
    // asked to spell anything (§4.6 of the art bible); text is composited in
    // text-composite.ts with real fonts instead.
    files: ['content/art/**/*.json'],
    plugins: { teresina: { rules: { 'no-generated-text': noGeneratedText } } },
    languageOptions: { ecmaVersion: 2022, sourceType: 'module' },
    rules: {
      'teresina/no-generated-text': 'error',
      // The TypeScript rule set is meaningless on JSON and fires on the
      // top-level object expression.
      '@typescript-eslint/no-unused-expressions': 'off',
      'no-unused-expressions': 'off',
    },
  },
  {
    // The rules core. It is a pure function of (save seed, actions) — §13.5 —
    // so wall-clock time and unseeded randomness are structurally banned here
    // rather than left to a test that could not catch them.
    files: ['src/core/**/*.ts'],
    plugins: { teresina: { rules: { 'no-nondeterminism': noNondeterminism } } },
    rules: {
      'teresina/no-nondeterminism': 'error',
    },
  },
  {
    files: ['tools/eslint/**/*.js', 'eslint.config.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'module' },
  },
  {
    // One-off Node maintenance scripts at the repo root (e.g.
    // migrate-placeholders.mjs): browser-oriented no-undef globals such as
    // `console` are defined in Node, so give them the Node globals too.
    files: ['*.mjs'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'module', globals: { console: 'readonly' } },
  },
)

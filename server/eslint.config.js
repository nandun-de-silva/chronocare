// ESLint rules for the API: recommended JavaScript rules for Node.js.
// Formatting (spaces, quotes) is left to Prettier, so the two never disagree.
const js = require('@eslint/js');
const globals = require('globals');
const prettier = require('eslint-config-prettier');

module.exports = [
  { ignores: ['node_modules', 'coverage', 'prisma/migrations'] },
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'commonjs',
      globals: { ...globals.node },
    },
  },
  {
    files: ['tests/**/*.js'],
    languageOptions: { globals: { ...globals.jest } },
  },
  {
    // CC-98: k6 runs this file itself, as an ES module with its own globals.
    files: ['tests/performance/load-test.js'],
    languageOptions: {
      sourceType: 'module',
      globals: { __ENV: 'readonly', __VU: 'readonly', open: 'readonly' },
    },
  },
  prettier,
];

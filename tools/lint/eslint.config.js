// Configuration ESLint du projet, lancée depuis la racine (`npm run lint`).
// Avec `-c`, les motifs de fichiers ci-dessous sont relatifs à la racine du dépôt.
import js from '@eslint/js';
import prettier from 'eslint-plugin-prettier/recommended';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/node_modules/**', '**/dist/**', 'tools/lint/**'] },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'module' },
    rules: {
      // Les paramètres préfixés par « _ » sont volontairement ignorés (signatures d'interface).
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
    },
  },

  {
    files: ['frontend/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },

  {
    files: ['backend/**/*.ts', 'shared/**/*.ts', '*.config.ts'],
    languageOptions: { globals: globals.node },
  },

  // Prettier en dernier : il formate le code et neutralise les règles de style qui le contrediraient.
  prettier,
);

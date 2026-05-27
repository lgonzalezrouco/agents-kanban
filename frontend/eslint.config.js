import eslintConfigPrettier from 'eslint-config-prettier';
import boundaries from 'eslint-plugin-boundaries';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { boundariesRules, boundariesSettings, typescriptRules } from '../eslint.config.shared.js';

const productionFiles = ['src/**/*.{ts,tsx}'];
const allFiles = ['src/**/*.{ts,tsx}', 'tests/**/*.{ts,tsx}'];

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**'] },
  {
    files: allFiles,
    extends: [...tseslint.configs.recommended, reactHooks.configs.flat.recommended],
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: productionFiles,
    extends: [...tseslint.configs.recommendedTypeChecked],
  },
  {
    files: ['tests/**/*.{ts,tsx}'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    files: allFiles,
    plugins: { boundaries, 'react-refresh': reactRefresh },
    settings: {
      ...boundariesSettings,
      react: { version: 'detect' },
    },
    rules: {
      ...boundariesRules,
      ...typescriptRules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  eslintConfigPrettier,
);

import eslintConfigPrettier from 'eslint-config-prettier';
import boundaries from 'eslint-plugin-boundaries';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { boundariesRules, boundariesSettings, typescriptRules } from '../eslint.config.shared.js';

const productionFiles = ['src/**/*.ts'];
const allFiles = ['src/**/*.ts', 'tests/**/*.ts'];

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**'] },
  {
    files: allFiles,
    extends: [...tseslint.configs.recommended],
    languageOptions: {
      globals: globals.node,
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
    files: ['tests/**/*.ts'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    files: allFiles,
    plugins: { boundaries },
    settings: boundariesSettings,
    rules: {
      ...boundariesRules,
      ...typescriptRules,
    },
  },
  eslintConfigPrettier,
);

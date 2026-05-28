import eslintConfigPrettier from 'eslint-config-prettier';
import boundaries from 'eslint-plugin-boundaries';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { typescriptRules } from '../eslint.config.shared.js';

const productionFiles = ['src/**/*.{ts,tsx}'];
const allFiles = ['src/**/*.{ts,tsx}', 'tests/**/*.{ts,tsx}'];

/** @type {import('eslint').Linter.RulesRecord} */
const frontendBoundariesRules = {
  'boundaries/dependencies': [
    'error',
    {
      default: 'disallow',
      rules: [
        {
          from: { type: 'model' },
          allow: [{ to: { type: 'model' } }],
        },
        {
          from: { type: 'api' },
          allow: [{ to: { type: 'api' } }, { to: { type: 'model' } }],
        },
        {
          from: { type: 'board' },
          allow: [
            { to: { type: 'board' } },
            { to: { type: 'model' } },
            { to: { type: 'config' } },
            { to: { type: 'components' } },
            { to: { type: 'lib' } },
          ],
        },
        {
          from: { type: 'config' },
          allow: [{ to: { type: '*' } }],
        },
        {
          from: { type: 'app' },
          allow: [
            { to: { type: 'app' } },
            { to: { type: 'board' } },
            { to: { type: 'config' } },
            { to: { type: 'components' } },
          ],
        },
        {
          from: { type: 'components' },
          allow: [{ to: { type: 'components' } }, { to: { type: 'lib' } }],
        },
        {
          from: { type: 'lib' },
          allow: [{ to: { type: 'lib' } }],
        },
      ],
    },
  ],
};

/** @type {import('eslint').Linter.Config['settings']} */
const frontendBoundariesSettings = {
  'import/resolver': {
    typescript: {
      alwaysTryTypes: true,
    },
  },
  'boundaries/elements': [
    { type: 'model', pattern: 'src/model/**' },
    { type: 'api', pattern: 'src/api/**' },
    { type: 'board', pattern: 'src/board/**' },
    { type: 'config', pattern: 'src/config/**' },
    { type: 'components', pattern: 'src/components/**' },
    { type: 'app', pattern: 'src/app/**' },
    { type: 'lib', pattern: 'src/lib/**' },
  ],
  'boundaries/ignore': ['**/*.test.ts', '**/*.test.tsx', 'tests/**'],
  'boundaries/dependency-nodes': ['import'],
};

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
      ...frontendBoundariesSettings,
      react: { version: 'detect' },
    },
    rules: {
      ...frontendBoundariesRules,
      ...typescriptRules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  eslintConfigPrettier,
);

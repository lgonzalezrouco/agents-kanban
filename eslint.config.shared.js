/** @type {import('eslint').Linter.RulesRecord} */
export const boundariesRules = {
  'boundaries/dependencies': [
    'error',
    {
      default: 'disallow',
      rules: [
        {
          from: { type: 'model' },
          allow: [{ to: { type: 'model' } }, { to: { type: 'shared' } }],
        },
        {
          from: { type: 'application' },
          allow: [
            { to: { type: 'application' } },
            { to: { type: 'model' } },
            { to: { type: 'shared' } },
          ],
        },
        {
          from: { type: 'infrastructure' },
          allow: [
            { to: { type: 'infrastructure' } },
            { to: { type: 'model' } },
            { to: { type: 'shared' } },
          ],
        },
        {
          from: { type: 'ui' },
          allow: [
            { to: { type: 'ui' } },
            { to: { type: 'application' } },
            { to: { type: 'model' } },
            { to: { type: 'shared' } },
            { to: { type: 'components' } },
          ],
        },
        {
          from: [{ type: 'config' }, { type: 'composition' }],
          allow: [{ to: { type: '*' } }],
        },
        {
          from: { type: 'components' },
          allow: [{ to: { type: 'components' } }, { to: { type: 'shared' } }],
        },
      ],
    },
  ],
};

/** @type {import('eslint').Linter.Config['settings']} */
export const boundariesSettings = {
  'import/resolver': {
    typescript: {
      alwaysTryTypes: true,
    },
  },
  'boundaries/elements': [
    { type: 'model', pattern: 'src/model/**' },
    { type: 'application', pattern: 'src/application/**' },
    { type: 'infrastructure', pattern: 'src/infrastructure/**' },
    { type: 'ui', pattern: 'src/ui/**' },
    { type: 'shared', pattern: 'src/shared/**' },
    { type: 'config', pattern: 'src/config/**' },
    { type: 'components', pattern: 'src/components/**' },
    { type: 'composition', pattern: 'src/main.ts' },
    { type: 'composition', pattern: 'src/App.tsx' },
  ],
  'boundaries/ignore': ['**/*.test.ts', '**/*.test.tsx', 'tests/**'],
  'boundaries/dependency-nodes': ['import'],
};

/** @type {import('eslint').Linter.RulesRecord} */
export const typescriptRules = {
  '@typescript-eslint/no-explicit-any': 'error',
  '@typescript-eslint/consistent-type-imports': 'error',
  '@typescript-eslint/no-unused-vars': [
    'error',
    { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
  ],
};

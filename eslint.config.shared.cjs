/** @type {import('eslint').Linter.Config} */
module.exports = {
  plugins: ['boundaries'],
  settings: {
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
  },
  rules: {
    'boundaries/element-types': [
      2,
      {
        default: 'disallow',
        rules: [
          { from: ['model'], allow: ['model', 'shared'] },
          { from: ['application'], allow: ['application', 'model', 'shared'] },
          {
            from: ['infrastructure'],
            allow: ['infrastructure', 'model', 'shared'],
          },
          {
            from: ['ui'],
            allow: ['ui', 'application', 'model', 'shared', 'components'],
          },
          { from: ['config', 'composition'], allow: ['*'] },
          { from: ['components'], allow: ['components', 'shared'] },
        ],
      },
    ],
  },
};

import neostandard from 'neostandard';

export default [
  ...neostandard({ env: ['node'], semi: true }),
  {
    ignores: ['coverage/**', 'benchmark/implementations/**']
  },
  {
    files: ['**/*.js'],
    languageOptions: {
      sourceType: 'commonjs'
    },
    linterOptions: {
      reportUnusedDisableDirectives: 'off'
    },
    // Preserve the existing source style during the config migration.
    rules: {
      camelcase: 'off',
      'no-var': 'off',
      'one-var': 'off',
      'no-useless-return': 'off',
      '@stylistic/indent': 'off',
      '@stylistic/operator-linebreak': 'off',
      '@stylistic/padded-blocks': 'off',
      '@stylistic/space-infix-ops': 'off',
      '@stylistic/spaced-comment': 'off'
    }
  },
  {
    files: ['index.js', 'lib/**/*.js', 'test/**/*.js'],
    languageOptions: {
      ecmaVersion: 5
    }
  }
];

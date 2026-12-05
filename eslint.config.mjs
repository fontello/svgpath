import neostandard from 'neostandard'

export default [
  ...neostandard({ env: ['node'] }),
  {
    ignores: ['coverage/**', 'benchmark/implementations/**']
  },
  {
    files: ['**/*.js'],
    languageOptions: {
      sourceType: 'commonjs'
    },
    rules: {
      camelcase: 'off',
      'no-var': 'off',
      'no-useless-return': 'off',
      '@stylistic/space-infix-ops': 'off'
    }
  },
  {
    files: ['index.js', 'lib/**/*.js', 'test/**/*.js'],
    languageOptions: {
      ecmaVersion: 5
    }
  }
]

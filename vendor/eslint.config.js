
export default [
  {
    files: ['**/*.{js,jsx}'],
    plugins: ['import/recommended'],
    settings: {
      'import/resolver': {
        alias: {
          map: [['@', './src']],
          extensions: ['.js', '.jsx'],
        },
      },
    },
    rules: {
      'import/no-unresolved': ['error', {
        commonjs: true,
        caseSensitive: true
      }],
    },
  },
]

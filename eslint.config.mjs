import js from '@eslint/js'
import stylistic from '@stylistic/eslint-plugin'
import { defineConfig, globalIgnores } from 'eslint/config'
import prettier from 'eslint-config-prettier/flat'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

const blocks = ['if', 'for', 'while', 'switch', 'try', 'function', 'class', 'multiline-block-like']
const guard = { selector: 'IfStatement', lineMode: 'singleline' }

export default defineConfig(
  globalIgnores([
    '**/dist/**',
    '**/coverage/**',
    '.data/**',
    '.husky/**',
    'playwright-report/**',
    'test-results/**',
  ]),
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommended],
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['apps/api/**/*.ts'],
    rules: {
      '@typescript-eslint/no-shadow': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
    },
  },
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
  },
  prettier,
  {
    files: ['apps/**/*.{ts,tsx}', 'shared/**/*.ts'],
    plugins: { '@stylistic': stylistic },
    rules: {
      '@stylistic/padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: 'import', next: '*' },
        { blankLine: 'any', prev: 'import', next: 'import' },
        { blankLine: 'always', prev: '*', next: [...blocks, 'return', 'multiline-export'] },
        { blankLine: 'always', prev: blocks, next: '*' },
        { blankLine: 'always', prev: ['const', 'let'], next: 'expression' },
        { blankLine: 'always', prev: 'expression', next: ['const', 'let'] },
        { blankLine: 'any', prev: guard, next: guard },
        {
          blankLine: 'any',
          prev: 'expression',
          next: { selector: 'ReturnStatement[argument=null]' },
        },
      ],
    },
  },
)

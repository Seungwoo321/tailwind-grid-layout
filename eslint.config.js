import sourceComments from './scripts/source-comments.mjs'
import strictComments from './scripts/strict-comments.mjs'
import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import storybook from 'eslint-plugin-storybook'

const tests = ['**/*.{test,spec}.{ts,tsx}']

export default tseslint.config(
  { ignores: ['**/dist/**', '**/.svelte-kit/**', '**/node_modules/**', '**/coverage/**',
    '**/.local/**', 'storybook-static/**', 'site-dist/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', {
        argsIgnorePattern: '^_', varsIgnorePattern: '^_'
      }],
      'no-unused-vars': 'off',
      'no-undef': 'off'
    }
  },
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    ignores: ['packages/vue/**/*.{ts,tsx}'],
    plugins: { react, 'react-hooks': reactHooks },
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error'
    },
    settings: { react: { version: '19.1.0' } }
  },
  ...storybook.configs['flat/recommended'],
  {
    files: tests,
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/no-unsafe-function-type': 'off'
    }
  },
  {
    files: ['**/*.stories.ts', '**/*.stories.tsx'],
    rules: { 'react-hooks/rules-of-hooks': 'off' }
  },
  {
    files: ['**/*.cjs'],
    languageOptions: {
      globals: {
        require: 'readonly', module: 'readonly', exports: 'readonly', __dirname: 'readonly',
        __filename: 'readonly', console: 'readonly', process: 'readonly', Buffer: 'readonly',
        global: 'readonly'
      }
    },
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
      'no-undef': 'error'
    }
  },
  {
    ...strictComments,
    files: ['**/*.{css,html,svelte,json}'],
    processor: sourceComments
  },
  { ...strictComments, files: ['**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'] }
)

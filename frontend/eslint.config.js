import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import boundaries from 'eslint-plugin-boundaries';
import eslintConfigPrettier from 'eslint-config-prettier';

export default [
  {
    ignores: ['node_modules/**', 'coverage/**', 'dist/**', 'public/**'],
  },
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
      globals: {
        ...globals.browser,
      },
    },
    plugins: {
      react,
      'react-hooks': reactHooks,
      boundaries,
    },
    settings: {
      react: {
        version: '19.0',
      },
      'boundaries/root-path': import.meta.dirname,
      'boundaries/include': ['src/**/*.{js,jsx}'],
      'boundaries/elements': [
        {
          type: 'feature-component',
          pattern: 'src/features/**/components/**/*.{js,jsx}',
          mode: 'full',
        },
        {
          type: 'feature-page',
          pattern: 'src/features/**/pages/**/*.{js,jsx}',
          mode: 'full',
        },
        {
          type: 'feature-hook',
          pattern: 'src/features/**/hooks/**/*.{js,jsx}',
          mode: 'full',
        },
        {
          type: 'feature-service',
          pattern: 'src/features/**/services/**/*.{js,jsx}',
          mode: 'full',
        },
        {
          type: 'feature-other',
          pattern: 'src/features/**/*.{js,jsx}',
          mode: 'full',
        },
        {
          type: 'shared-api',
          pattern: 'src/shared/api/**/*.{js,jsx}',
          mode: 'full',
        },
        {
          type: 'shared-ui',
          pattern: 'src/shared/components/**/*.{js,jsx}',
          mode: 'full',
        },
        {
          type: 'shared-layout',
          pattern: 'src/shared/layouts/**/*.{js,jsx}',
          mode: 'full',
        },
        {
          type: 'shared-other',
          pattern: 'src/shared/**/*.{js,jsx}',
          mode: 'full',
        },
        {
          type: 'config',
          pattern: 'src/config/**/*.{js,jsx}',
          mode: 'full',
        },
        {
          type: 'app',
          pattern: 'src/app/**/*.{js,jsx}',
          mode: 'full',
        },
        {
          type: 'entry',
          pattern: 'src/*.{js,jsx}',
          mode: 'full',
        },
      ],
    },
    rules: {
      ...react.configs.recommended.rules,
      ...react.configs['jsx-runtime'].rules,
      ...reactHooks.configs.recommended.rules,
      'no-console': 'error',
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@supabase/*'],
              message: 'Frontend must never access Supabase directly; use the backend /api/v1.',
            },
          ],
        },
      ],
      'boundaries/element-types': [
        'error',
        {
          default: 'disallow',
          rules: [
            {
              from: ['entry', 'app'],
              allow: [
                'entry',
                'app',
                'config',
                'shared-api',
                'shared-ui',
                'shared-layout',
                'shared-other',
                'feature-page',
                'feature-component',
                'feature-hook',
                'feature-service',
                'feature-other',
              ],
            },
            {
              from: 'feature-component',
              allow: ['feature-component', 'feature-other', 'shared-ui', 'shared-other', 'config'],
            },
            {
              from: 'feature-page',
              allow: [
                'feature-page',
                'feature-component',
                'feature-hook',
                'feature-other',
                'shared-ui',
                'shared-other',
                'config',
              ],
            },
            {
              from: 'feature-hook',
              allow: [
                'feature-hook',
                'feature-service',
                'feature-other',
                'shared-api',
                'shared-other',
                'config',
              ],
            },
            {
              from: 'feature-service',
              allow: ['feature-service', 'feature-other', 'shared-api', 'shared-other', 'config'],
            },
            {
              from: 'feature-other',
              allow: ['feature-other', 'shared-other', 'config'],
            },
            {
              from: 'shared-ui',
              allow: ['shared-ui', 'shared-other', 'config'],
            },
            {
              from: 'shared-layout',
              allow: ['shared-layout', 'shared-ui', 'shared-other', 'config'],
            },
            {
              from: 'shared-api',
              allow: ['shared-api', 'shared-other', 'config'],
            },
            {
              from: 'shared-other',
              allow: ['shared-other', 'config'],
            },
            {
              from: 'config',
              allow: ['config'],
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/features/**/components/**/*.{js,jsx}', 'src/shared/components/**/*.{js,jsx}'],
    rules: {
      'no-restricted-globals': [
        'error',
        {
          name: 'fetch',
          message: 'Do not call fetch inside UI components; move HTTP calls to services/hooks.',
        },
      ],
    },
  },
  {
    files: [
      '**/*.test.{js,jsx}',
      'vitest.config.js',
      'vite.config.js',
      'tailwind.config.js',
      'postcss.config.js',
      'eslint.config.js',
      'src/test-setup.js',
    ],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
    rules: {
      'no-console': 'off',
      'boundaries/element-types': 'off',
    },
  },
  eslintConfigPrettier,
];

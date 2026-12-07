import js from '@eslint/js';
import globals from 'globals';
import boundaries from 'eslint-plugin-boundaries';
import eslintConfigPrettier from 'eslint-config-prettier';

export default [
  {
    ignores: ['node_modules/**', 'coverage/**', 'dist/**'],
  },
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      globals: {
        ...globals.node,
      },
    },
    plugins: {
      boundaries,
    },
    settings: {
      'boundaries/root-path': import.meta.dirname,
      'boundaries/include': ['src/**/*.js'],
      'boundaries/elements': [
        {
          type: 'module-routes',
          pattern: 'src/modules/*/*.routes.js',
          mode: 'full',
          capture: ['module'],
        },
        {
          type: 'module-controller',
          pattern: 'src/modules/*/*.controller.js',
          mode: 'full',
          capture: ['module'],
        },
        {
          type: 'module-service',
          pattern: 'src/modules/*/*.service.js',
          mode: 'full',
          capture: ['module'],
        },
        {
          type: 'module-repository',
          pattern: 'src/modules/*/*.repository.js',
          mode: 'full',
          capture: ['module'],
        },
        {
          type: 'module-public',
          pattern: 'src/modules/*/index.js',
          mode: 'full',
          capture: ['module'],
        },
        {
          type: 'module-internal',
          pattern: 'src/modules/*/**/*.js',
          mode: 'full',
          capture: ['module'],
        },
        {
          type: 'core',
          pattern: 'src/core/**/*.js',
          mode: 'full',
        },
        {
          type: 'infrastructure',
          pattern: 'src/infrastructure/**/*.js',
          mode: 'full',
        },
        {
          type: 'shared',
          pattern: 'src/shared/**/*.js',
          mode: 'full',
        },
        {
          type: 'config',
          pattern: 'src/config/**/*.js',
          mode: 'full',
        },
        {
          type: 'app',
          pattern: 'src/*.js',
          mode: 'full',
        },
        {
          type: 'scripts',
          pattern: 'src/scripts/**/*.js',
          mode: 'full',
        },
      ],
    },
    rules: {
      'no-console': 'error',
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'boundaries/no-unknown': 'error',
      'boundaries/no-unknown-files': 'error',
      'boundaries/element-types': [
        'error',
        {
          default: 'disallow',
          rules: [
            {
              from: ['app', 'scripts'],
              allow: [
                'app',
                'scripts',
                'config',
                'core',
                'infrastructure',
                'shared',
                'module-public',
              ],
            },
            {
              from: 'module-public',
              allow: [
                ['module-routes', { module: '${from.module}' }],
                ['module-controller', { module: '${from.module}' }],
                ['module-service', { module: '${from.module}' }],
                ['module-repository', { module: '${from.module}' }],
                ['module-internal', { module: '${from.module}' }],
                'module-public',
                'core',
                'shared',
                'config',
              ],
            },
            {
              from: 'module-routes',
              allow: [
                ['module-controller', { module: '${from.module}' }],
                ['module-internal', { module: '${from.module}' }],
                'shared',
                'config',
              ],
            },
            {
              from: 'module-controller',
              allow: [
                ['module-service', { module: '${from.module}' }],
                ['module-internal', { module: '${from.module}' }],
                'core',
                'shared',
                'config',
              ],
            },
            {
              from: 'module-service',
              allow: [
                ['module-repository', { module: '${from.module}' }],
                ['module-internal', { module: '${from.module}' }],
                'module-public',
                'core',
                'shared',
                'config',
              ],
            },
            {
              from: 'module-repository',
              allow: [
                ['module-internal', { module: '${from.module}' }],
                'core',
                'shared',
                'config',
              ],
            },
            {
              from: 'module-internal',
              allow: [
                ['module-internal', { module: '${from.module}' }],
                'core',
                'shared',
                'config',
              ],
            },
            {
              from: 'core',
              allow: ['core', 'shared', 'config'],
            },
            {
              from: 'infrastructure',
              allow: ['infrastructure', 'core', 'shared', 'config'],
            },
            {
              from: 'shared',
              allow: ['shared', 'core', 'config'],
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
    files: ['src/modules/*/*.service.js'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'express',
              message:
                'Services must not import express (keep HTTP concerns in controllers/routes).',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['tests/**/*.js'],
    rules: {
      'no-console': 'off',
      'boundaries/no-unknown': 'off',
      'boundaries/no-unknown-files': 'off',
      'boundaries/element-types': 'off',
    },
  },
  eslintConfigPrettier,
];

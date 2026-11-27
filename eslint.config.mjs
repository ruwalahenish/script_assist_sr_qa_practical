import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  { ignores: ['node_modules', 'playwright-report', 'test-results', '.auth'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  {
    rules: {
      // The assignment bans fixed sleeps; enforce it mechanically.
      'no-restricted-properties': [
        'error',
        {
          property: 'waitForTimeout',
          message: 'Hard waits cause flakiness. Use web-first assertions or auto-waiting.',
        },
      ],
      '@typescript-eslint/no-floating-promises': 'off',
    },
  },
);

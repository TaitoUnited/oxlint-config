// @vitest-environment node

import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { rule } from './rule.js';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: { lang: 'tsx' },
    sourceType: 'module',
  },
});

ruleTester.run('no-infinite-for-loop', rule, {
  valid: [
    'for (let index = 0; index < items.length; index++) {}',
    'for (; queue.length > 0; ) { queue.shift(); }',
    'while (true) { if (done()) break; }',
    'for (const item of items) {}',
    'for (const key in record) {}',
  ],
  invalid: [
    'for (;;) { if (done()) break; }',
    'for (;;);',
    'for (let attempt = 0; ; attempt++) { if (tryConnect(attempt)) break; }',
    'function poll() { for (;;) { if (ready()) return; } }',
  ].map(code => ({
    code,
    output: null,
    errors: [{ messageId: 'missingCondition' }],
  })),
});

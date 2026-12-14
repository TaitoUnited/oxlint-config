# Vitest preset

`@taito/oxlint-config/vitest` is for projects tested with [Vitest](https://vitest.dev). It enables Oxlint's `vitest` plugin.

```ts
import base from '@taito/oxlint-config';
import vitest from '@taito/oxlint-config/vitest';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [base, vitest],
  env: base.env,
});
```

## Built-in rules

- **No leftovers:** no focused (`.only`), disabled (`.skip`) or commented-out tests.
- **Meaningful tests:** every test asserts something, with no conditional `expect` calls, no conditional tests and no standalone `expect` outside a test.
- **Valid API use:** valid `describe` callbacks, titles and `expect` calls, awaited `expect.poll`, and `vi.hoisted`/`vi.mock` at the top of the file.
- **Readable layout:** a blank line around `describe`, test and hook (`beforeEach`, `afterAll` and so on) calls, also single-line ones.
- **Clearer assertions:** `toBe` for primitives, messages for `toThrow`, and type parameters for `vi.fn()`.

See [`configs/vitest.js`](../configs/vitest.js) for the full list.

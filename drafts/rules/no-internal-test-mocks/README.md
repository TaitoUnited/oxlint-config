# `taito-drafts/no-internal-test-mocks`

> [!NOTE]
> This is a draft rule. It is not part of the published plugin or any preset.

Keeps application code real in tests and limits mocking to the network boundary. In files that import `vitest`, it reports:

- `vi.mock`, `vi.spyOn`, mock implementations, `Object.assign` and assignments that replace internal modules (`./`, `../`, `@/`, `~/`);
- mocks of database and framework packages that should stay real;
- `fetch`, `XMLHttpRequest` and `WebSocket` stubs, and network client mocks. Client tests should rely on API or end-to-end tests, and server tests should use [MSW](https://mswjs.io);
- other HTTP mocking libraries (`nock`, `fetch-mock`, ...), and MSW or Apollo `MockedProvider` in client code;
- mocks of any external module in server integration tests.

<!-- filename: src/user/user.test.ts -->

**Bad**

```ts
import { expect, it, vi } from 'vitest';

import { userDao } from './user.dao';
import { userService } from './user.service';

vi.mock('./user.dao');

it('creates a user', async () => {
  vi.mocked(userDao.insert).mockResolvedValue({ id: '1', name: 'Ada' });

  expect(await userService.createUser({ name: 'Ada' })).toEqual({
    id: '1',
    name: 'Ada',
  });
});
```

**Good**

```ts
import { expect, it } from 'vitest';

import { userService } from './user.service';

it('creates a user', async () => {
  const user = await userService.createUser({ name: 'Ada' });

  expect(user.name).toBe('Ada');
});
```

| Option                   | Default                                             | Description                                                                           |
| ------------------------ | --------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `boundary`               | `'application'`                                     | `'client'` or `'server'`. Selects the guidance and the built-in real-dependency list. |
| `networkPackages`        | `[]`                                                | Extra packages treated as network clients.                                            |
| `realDependencies`       | `[]`                                                | Extra packages that must never be mocked.                                             |
| `integrationTestPattern` | `\.test\.(?:integration\|(?:rest\|graphql)\.api)\.` | Server test files in which no external module may be mocked.                          |

## Why it is a draft

Its defaults come from one project: the built-in network package list includes that project's vendor SDKs (`googleapis`, `arctic`, `@ai-sdk/*`, ...), the default `integrationTestPattern` matches its test file naming, and client tests may not use MSW or Apollo `MockedProvider` at all. To promote it, trim the built-in lists to general HTTP clients, drop or generalize the default test pattern, and decide whether the client policy belongs in a shared config.

# Base preset

`@taito/oxlint-config` is the preset for every JavaScript and TypeScript project. Extend it first and add the other presets after it.

```ts
import base from '@taito/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [base],
  env: base.env,
});
```

The preset turns on type-aware linting, so install a type-aware backend next to `oxlint`: `tsrs` or `oxlint-tsgolint`. See [Installation](../README.md#requirements).

## Built-in rules

The preset enables about 360 rules from the `eslint`, `typescript`, `unicorn`, `import`, `oxc` and `promise` plugins: every `correctness` rule and about 250 more. Highlights:

- **Type-aware TypeScript rules:** no floating or misused promises, no unsafe `any` flow, `switch` exhaustiveness, `strict-void-return`, `prefer-nullish-coalescing` and `no-unnecessary-condition`.
- **Consistency:** `type` instead of `interface`, inline `type` imports, function declarations instead of function expressions (`func-style`), and no barrel files.
- **No default exports**, except in tooling config files (`*.config.*`), Storybook files and stories.
- **Unused code:** unused variables, arguments and caught errors may be prefixed with `_`.

See [`configs/base.js`](../configs/base.js) for the full list.

## Custom rules

| Rule                                                                                                             | Fix |
| ---------------------------------------------------------------------------------------------------------------- | --- |
| [`no-chained-type-assertions`](#taitono-chained-type-assertions)                                                 |     |
| [`no-infinite-for-loop`](#taitono-infinite-for-loop)                                                             |     |
| [`no-manual-shape-validation`](#taitono-manual-shape-validation)                                                 |     |
| [`no-object-parameters`](#taitono-object-parameters)                                                             |     |
| [`no-positional-func-args`](#taitono-positional-func-args)                                                       |     |
| [`no-redundant-calc`](#taitono-redundant-calc)                                                                   |     |
| [`require-disable-reason`](#taitorequire-disable-reason)                                                         |     |
| [`readability-padding-around-control-flow`](#taitoreadability-padding-around-control-flow)                       | ✓   |
| [`readability-padding-around-function`](#taitoreadability-padding-around-function)                               | ✓   |
| [`readability-padding-around-multiline-statement`](#taitoreadability-padding-around-multiline-statement)         | ✓   |
| [`readability-padding-around-multiline-variable`](#taitoreadability-padding-around-multiline-variable)           | ✓   |
| [`readability-padding-between-top-level-declarations`](#taitoreadability-padding-between-top-level-declarations) | ✓   |
| [`readability-padding-no-extra-empty-lines`](#taitoreadability-padding-no-extra-empty-lines)                     | ✓   |

### `taito/no-chained-type-assertions`

Disallows chained assertions such as `value as unknown as Shape`, which skip TypeScript's compatibility check. `as const` chains are allowed.

**Bad**

```ts
const user = response as unknown as User;
```

**Good**

```ts
const user = parseUser(response);
```

### `taito/no-infinite-for-loop`

Disallows `for` loops without a condition, such as `for (;;)`. A loop like that ends only through `break`, `return` or `throw`, which the header does not show. Write the exit condition in the header, or use `while (true)` when the loop really is endless.

**Bad**

```ts
for (;;) {
  const job = queue.shift();

  if (!job) {
    break;
  }

  await run(job);
}
```

**Good**

```ts
while (queue.length > 0) {
  await run(queue.shift());
}
```

### `taito/no-manual-shape-validation`

Reports hand-written checks on `unknown` data: `isRecord`-style type guards, `typeof x === 'object' && x !== null`, and property probes such as `typeof value.type`, `'key' in value`, `Reflect.get` and `Object.hasOwn`. Validate the data once with a [TypeBox](https://github.com/sinclairzx81/typebox), [Valibot](https://valibot.dev) or [Zod](https://zod.dev) schema instead. The message names the library the file imports.

Untrusted values are `unknown` and `Record<string, unknown>` parameters and variables, `JSON.parse()` and `await response.json()` results, and anything read from them. A value counts as typed after `instanceof`, a schema check, or a type guard with a specific predicate.

Values passed to other functions or returned from calls such as `Promise.all()` are not followed.

**Bad**

```ts
// A hand-written type guard.
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
```

```ts
// Probing parsed JSON.
const parsed = JSON.parse(text);

if ('version' in parsed && typeof parsed.version === 'number') {
  migrate(parsed.version);
}
```

```ts
// Checking a response body by hand.
const body = await response.json();

if (typeof body !== 'object' || body === null || !Object.hasOwn(body, 'id')) {
  throw new Error('Invalid user');
}
```

```ts
// Values read from untrusted data stay untrusted.
function readStart(value: Record<string, unknown>) {
  const { attrs } = value;
  const start = isRecord(attrs) ? attrs.start : undefined;

  return typeof start === 'number' && Number.isInteger(start) ? start : 0;
}
```

```ts
// Probing array elements.
function readLabels(items: unknown[]) {
  return items.filter(item => typeof item.label === 'string');
}
```

```ts
// A loose guard such as `isRecord` does not make the value typed.
function readText(node: unknown) {
  if (!isRecord(node)) return '';

  return typeof node.text === 'string' ? node.text : '';
}
```

**Good**

```ts
// A schema check narrows the value.
import { Type } from 'typebox';
import { Value } from 'typebox/value';

const NodeSchema = Type.Object({ text: Type.String() });

function readText(node: unknown) {
  return Value.Check(NodeSchema, node) ? node.text : '';
}
```

```ts
// instanceof, primitive checks and declared types are fine.
function isMissingFile(error: unknown) {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT';
}

function isSafeId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value);
}

function readTags(tags: unknown[]) {
  return tags.filter(tag => typeof tag === 'string');
}

function toLabel(value: string | number | { label: string } | null) {
  if (typeof value === 'object' && value !== null) {
    return value.label;
  }

  return String(value ?? '');
}
```

| Option                 | Default  | Description                                                                                                                                                    |
| ---------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `schemaLibrary`        | `'auto'` | `'typebox'`, `'valibot'` or `'zod'` names that library in messages. `'typebox'` and `'zod'` also accept their method calls on schemas imported from elsewhere. |
| `schemaCalls`          | `[]`     | Extra callees accepted as schema checks, such as `'validator.Check'`.                                                                                          |
| `untrustedSources`     | `[]`     | Extra callees whose result is untrusted, such as `'readJsonFile'`.                                                                                             |
| `allowCatchParameters` | `true`   | Allow probing catch-clause parameters, such as Node.js error codes.                                                                                            |

### `taito/no-object-parameters`

Disallows the broad `object` type in parameter annotations, including through local type aliases and unions. `object` gives no property contract. Use a concrete type, or `unknown` at a validation boundary. Generic constraints such as `<T extends object>` are allowed.

**Bad**

```ts
export function saveUser(user: object) {
  return database.insert(user);
}
```

**Good**

```ts
export function saveUser(user: { id: string; name: string }) {
  return database.insert(user);
}
```

### `taito/no-positional-func-args`

Function declarations may take at most two positional parameters, and two parameters may not share the same primitive type (`string`, `number`, `boolean`), because call sites can swap them silently. Use a single object parameter instead. Inline callbacks are ignored because they usually implement a third-party signature.

**Bad**

```ts
export function renameFile(from: string, to: string) {
  return fs.rename(from, to);
}
```

**Good**

```ts
export function renameFile({ from, to }: { from: string; to: string }) {
  return fs.rename(from, to);
}
```

### `taito/no-redundant-calc`

Disallows `calc()` around a single value that has no arithmetic operator. It checks every string and template literal, so it covers inline styles, CSS-in-JS libraries and CSS strings as well as Panda styles.

**Bad**

```ts
const panelWidth = 'calc(var(--panel-width))';
```

**Good**

```ts
const panelWidth = 'var(--panel-width)';
const contentWidth = 'calc(100% - var(--panel-width))';
```

### `taito/require-disable-reason`

Requires a reason after `--` in every `oxlint-disable` and `eslint-disable` comment. A disabled rule is an exception to the team's conventions, and the reason tells reviewers and later readers why it is safe. This matches `typescript/ban-ts-comment`, which requires a description for `@ts-expect-error`.

**Bad**

```ts
// oxlint-disable-next-line typescript/no-unsafe-type-assertion
const user = response.data as User;
```

**Good**

```ts
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the API schema guarantees this shape
const user = response.data as User;
```

### Readable spacing

The `readability-padding-*` rules add blank lines that a formatter does not enforce, so that a file reads in clear blocks. Each boundary is reported by only one rule, and `readability-padding-no-extra-empty-lines` removes excess blank lines. All of them are fixable.

### `taito/readability-padding-around-control-flow`

Requires exactly one blank line before and after multiline `if`, `for`, `while`, `do`, `switch` and `try` statements.

**Bad**

```ts
export function clamp(value: number) {
  const limit = 10;
  if (value > limit) {
    return limit;
  }
  return value;
}
```

**Good**

```ts
export function clamp(value: number) {
  const limit = 10;

  if (value > limit) {
    return limit;
  }

  return value;
}
```

### `taito/readability-padding-around-function`

Requires exactly one blank line around function declarations, class methods and object methods. Overload signatures stay together.

**Bad**

```ts
export function first() {
  return 1;
}
export function second() {
  return 2;
}
```

**Good**

```ts
export function first() {
  return 1;
}

export function second() {
  return 2;
}
```

### `taito/readability-padding-around-multiline-statement`

Requires exactly one blank line around other multiline statements, such as a function call spread over several lines.

**Bad**

```ts
export function saveUser(user: User) {
  database.insert(user);
  logger.info({
    message: 'User saved',
    userId: user.id,
  });
  return user;
}
```

**Good**

```ts
export function saveUser(user: User) {
  database.insert(user);

  logger.info({
    message: 'User saved',
    userId: user.id,
  });

  return user;
}
```

### `taito/readability-padding-around-multiline-variable`

Requires exactly one blank line next to multiline variable declarations.

**Bad**

```ts
export function createUser(name: string) {
  const id = createId();
  const user = {
    id,
    name,
  };
  return user;
}
```

**Good**

```ts
export function createUser(name: string) {
  const id = createId();

  const user = {
    id,
    name,
  };

  return user;
}
```

### `taito/readability-padding-between-top-level-declarations`

Requires a blank line between top-level declarations. Consecutive single-line declarations of the same kind, such as several `const` or `type` declarations, may stay grouped.

**Bad**

```ts
type UserId = string;
const defaultUserId: UserId = 'anonymous';
```

**Good**

```ts
type UserId = string;

const defaultUserId: UserId = 'anonymous';
const systemUserId: UserId = 'system';
```

### `taito/readability-padding-no-extra-empty-lines`

Disallows more than one consecutive blank line, and blank lines directly inside the start or end of blocks, classes, objects, arrays, type literals and JSX elements.

**Bad**

<!-- prettier-ignore -->
```ts
export function getUser(id: string) {

  return database.find(id);


}
```

**Good**

```ts
export function getUser(id: string) {
  return database.find(id);
}
```

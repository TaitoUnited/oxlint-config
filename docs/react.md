# React preset

`@taito/oxlint-config/react` is for client-rendered React apps that use [React Compiler](https://react.dev/learn/react-compiler). It sets the `browser` environment and enables Oxlint's `react` and `jsx-a11y` plugins together with [ESLint React](https://eslint-react.xyz) (`react-x`, `react-jsx`, `react-dom`, `react-web-api` and `react-naming-convention`).

```ts
import base from '@taito/oxlint-config';
import react from '@taito/oxlint-config/react';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [base, react],
  env: { ...base.env, ...react.env },
});
```

## TypeScript 7

ESLint React loads the TypeScript compiler API through `@typescript-eslint`. TypeScript 7.0 does not ship that API, so with plain `typescript@7` Oxlint fails to load the preset with an error such as `Failed to load JS plugin ... eslint-plugin-react-x`. `tsrs` does not help, because it only runs Oxlint's own type-aware rules.

Install TypeScript 6 [side by side](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/#running-side-by-side-with-typescript-6.0) with TypeScript 7 instead. The `typescript` name points to the 6.0 API package for the plugins, and `npx tsc` runs TypeScript 7:

```json
{
  "devDependencies": {
    "@typescript/native": "npm:typescript@^7.0.2",
    "typescript": "npm:@typescript/typescript6@^6.0.2"
  }
}
```

Projects that only use TypeScript 6 need no changes.

## Built-in rules

- **React Compiler:** no manual memoization. `useCallback`, `useMemo` and `memo` are restricted (also as `React.*`), and the compiler rules (`purity`, `immutability`, `refs`, `set-state-in-render`, `static-components`, ...) are on.
- **Hooks and effects:** rules of hooks, no state set in effects, and no derived state in effects. `exhaustive-deps` is off, because the compiler handles dependencies and [`taito/react-no-function-deps-in-effect`](#taitoreact-no-function-deps-in-effect) covers the common mistake.
- **Modern APIs:** no `forwardRef`, `<Context.Provider>`, `useContext`, `createRef` or legacy lifecycle methods.
- **Leaks:** event listeners, intervals, timeouts and resize observers must be cleaned up.
- **Accessibility:** most `jsx-a11y` rules, including alt text, valid ARIA, keyboard support for click handlers and labels for form controls.
- **Safety:** no `dangerouslySetInnerHTML`, `javascript:` URLs, unsafe `target="_blank"` or unsandboxed iframes.

See [`configs/react.js`](../configs/react.js) for the full list. To add your own `no-restricted-imports` entries without losing the preset's, see [Customizing](../README.md#customizing).

## Custom rules

| Rule                                                                                         | Fix |
| -------------------------------------------------------------------------------------------- | --- |
| [`no-ssr-guards`](#taitono-ssr-guards)                                                       |     |
| [`react-lazy-load-dialogs`](#taitoreact-lazy-load-dialogs)                                   |     |
| [`react-no-function-deps-in-effect`](#taitoreact-no-function-deps-in-effect)                 |     |
| [`readability-padding-between-jsx-siblings`](#taitoreadability-padding-between-jsx-siblings) | ✓   |

### `taito/no-ssr-guards`

Disallows `typeof window === 'undefined'` and `'document' in globalThis` guards for browser globals. Taito React apps render only in the browser, so such guards are dead code. For a server-rendered app, or code shared with a server, turn the rule off:

```ts
rules: {
  'taito/no-ssr-guards': 'off',
}
```

**Bad**

```ts
export function getViewportWidth() {
  return typeof window === 'undefined' ? 0 : window.innerWidth;
}
```

**Good**

```ts
export function getViewportWidth() {
  return window.innerWidth;
}
```

### `taito/react-lazy-load-dialogs`

Requires components whose name ends in `Dialog` to be lazy-loaded with [`loadable`](https://loadable-components.com) or React [`lazy`](https://react.dev/reference/react/lazy) when they are imported from application modules (`./`, `../`, `@/`, `~/`). Dialogs are not visible at first, so they should stay out of the importing bundle. Preload a dialog on user interaction, for example on hover. Tests and stories are ignored.

<!-- filename: src/features/user/user-page.tsx -->

**Bad**

```tsx
import { EditUserDialog } from './edit-user-dialog';

export function UserPage() {
  return <EditUserDialog />;
}
```

**Good**

```tsx
import loadable from '@loadable/component';

const EditUserDialog = loadable(() =>
  import('./edit-user-dialog').then(mod => mod.EditUserDialog)
);

export function UserPage() {
  return <EditUserDialog />;
}
```

The rule suggests `loadable` by default, because its components have a `preload()` method for loading the dialog before it opens. For projects without `loadable`, set `loader: 'lazy'` and the rule suggests React `lazy` instead:

```ts
rules: {
  'taito/react-lazy-load-dialogs': ['error', { loader: 'lazy' }],
}
```

Render the dialog inside `<Suspense>`, and preload it by calling the same `import()` early:

```tsx
const EditUserDialog = lazy(() =>
  import('./edit-user-dialog').then(mod => ({ default: mod.EditUserDialog }))
);
```

| Option          | Default                         | Description                                                                                    |
| --------------- | ------------------------------- | ---------------------------------------------------------------------------------------------- |
| `ignorePattern` | `(^\|/)src/components/ui(/\|$)` | Resolved import paths that may be imported statically, such as the UI kit's dialog primitives. |
| `loader`        | `'loadable'`                    | `'loadable'` or `'lazy'`: the lazy-loading API that the messages suggest.                      |

### `taito/react-no-function-deps-in-effect`

Disallows functions in `useEffect` dependency arrays. A new function reference on every render rarely reflects what the effect depends on, and it makes the effect run too often. Read the latest callback with `useEffectEvent`, or move the logic into the effect. The rule recognizes local functions, function-typed props and parameters, and the known callable outputs of `react-hook-form` (`useForm`, `useFormContext`), Apollo `useMutation` and AI SDK `useChat`.

**Bad**

```tsx
import { useEffect } from 'react';

export function SearchField({
  query,
  onSearch,
}: {
  query: string;
  onSearch: (query: string) => void;
}) {
  useEffect(() => {
    onSearch(query);
  }, [query, onSearch]);

  return <input value={query} readOnly />;
}
```

**Good**

```tsx
import { useEffect, useEffectEvent } from 'react';

export function SearchField({
  query,
  onSearch,
}: {
  query: string;
  onSearch: (query: string) => void;
}) {
  const search = useEffectEvent(onSearch);

  useEffect(() => {
    search(query);
  }, [query]);

  return <input value={query} readOnly />;
}
```

### `taito/readability-padding-between-jsx-siblings`

Requires a blank line after multiline JSX children (elements, fragments and expression containers), so that the structure of a component reads in blocks. Elements that contain text are left alone. Fixable.

**Bad**

```tsx
export const profile = (
  <article>
    <header>
      <h2>Ada Lovelace</h2>
    </header>
    <p>Mathematician</p>
  </article>
);
```

**Good**

```tsx
export const profile = (
  <article>
    <header>
      <h2>Ada Lovelace</h2>
    </header>

    <p>Mathematician</p>
  </article>
);
```

## Opt-in rules

This rule depends on a project's libraries, so it is off by default.

| Rule                                                                         | Use it when                                          |
| ---------------------------------------------------------------------------- | ---------------------------------------------------- |
| [`tanstack-router-no-route-imports`](#taitotanstack-router-no-route-imports) | The app uses TanStack Router with code-split routes. |

Enable it in your config:

```ts
rules: {
  'taito/tanstack-router-no-route-imports': 'error',
}
```

### `taito/tanstack-router-no-route-imports`

Disallows static imports from [TanStack Router](https://tanstack.com/router) route modules (`*.route.tsx` by default). Each route is its own code-split chunk, and a static import bundles the route, and everything it imports, into the importing module. Access another route with `getRouteApi()`, and move code that several routes share into a separate module. Type-only imports and dynamic `import()` calls are allowed, and generated route trees (`*.gen.ts`) are skipped.

<!-- filename: src/features/user/user-toolbar.tsx -->

**Bad**

```tsx
import { Route as userRoute } from './user.route';

export function UserToolbar() {
  const { userId } = userRoute.useParams();

  return <EditUserButton userId={userId} />;
}
```

**Good**

```tsx
import { getRouteApi } from '@tanstack/react-router';

const userRoute = getRouteApi('/users/$userId');

export function UserToolbar() {
  const { userId } = userRoute.useParams();

  return <EditUserButton userId={userId} />;
}
```

| Option               | Default                     | Description                                                    |
| -------------------- | --------------------------- | -------------------------------------------------------------- |
| `routeModulePattern` | `\.route(\.[cm]?[jt]sx?)?$` | Import sources that are route modules.                         |
| `ignorePattern`      | `\.gen\.[cm]?[jt]sx?$`      | File paths that may import route modules, such as route trees. |

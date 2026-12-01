# `taito-drafts/react-no-redundant-stack`

> [!NOTE]
> This is a draft rule. It is not part of the published plugin or any preset.

Reports a `Stack` component that lays out at most one child when it sets only `gap`, `direction` or `wrap`, because there is nothing to stack. It also reports Panda `styled()` calls without a style config.

**Bad**

```tsx
import { Stack } from '@/components/ui/stack';

export const field = (
  <Stack gap="2">
    <input name="email" />
  </Stack>
);
```

**Good**

```tsx
import { Stack } from '@/components/ui/stack';

export const field = (
  <Stack gap="2">
    <label htmlFor="email">Email</label>
    <input id="email" name="email" />
  </Stack>
);
```

| Option                | Default                        | Description                                                                                                    |
| --------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `stackModules`        | `['@/components/ui/stack']`    | Import specifiers of the project's Stack component. Relative imports that resolve to the same path also match. |
| `styledModulePattern` | `(design\|styled)-system/jsx$` | Import sources that export Panda's `styled`.                                                                   |

## Why it is a draft

It assumes the project's own `Stack` component API (`gap`, `direction`, `wrap`, `align`, `justify`, `grow`). To promote it, make the layout and pass-through props configurable, and consider splitting the unrelated `styled()` check into its own rule.

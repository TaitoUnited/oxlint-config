# `taito-drafts/panda-no-pointer-cursor`

> [!NOTE]
> This is a draft rule. It is not part of the published plugin or any preset.

Disallows `cursor: 'pointer'` in Panda styles. Only links show a pointer cursor. Buttons and other controls keep the default cursor.

**Bad**

```ts
import { css } from 'styled-system/css';

export const button = css({
  cursor: 'pointer',
  paddingInline: '4',
});
```

**Good**

```ts
import { css } from 'styled-system/css';

export const button = css({
  paddingInline: '4',
});
```

## Why it is a draft

It encodes a house style (only links get a pointer cursor) that not every project shares. To promote it, agree on the convention across Taito projects first.

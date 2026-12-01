# `taito-drafts/graphql-mutation-returns-entity`

> [!NOTE]
> This is a draft rule. It is not part of the published plugin or any preset.

In `*.resolver.ts` files, Pothos `builder.mutationField` and `builder.mutationFields` must return the changed entity instead of a scalar (`Boolean`, `String`, `Int` or `Float`), so that the client cache updates without a refetch. Deletions return the deleted `ID`.

<!-- filename: src/user/user.resolver.ts -->

**Bad**

```ts
builder.mutationField('renameUser', t =>
  t.field({
    type: 'Boolean',
    args: {
      id: t.arg.id({ required: true }),
      name: t.arg.string({ required: true }),
    },
    resolve: async (_root, args) => {
      await userService.renameUser(args);

      return true;
    },
  })
);
```

**Good**

```ts
builder.mutationField('renameUser', t =>
  t.field({
    type: User,
    args: {
      id: t.arg.id({ required: true }),
      name: t.arg.string({ required: true }),
    },
    resolve: (_root, args) => userService.renameUser(args),
  })
);
```

## Why it is a draft

It only runs in files whose name ends in `.resolver.ts`, without an option to change that. To promote it, add a file pattern option (for example `\.resolver\.[cm]?[jt]s$`).

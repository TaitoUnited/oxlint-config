# GraphQL preset

`@taito/oxlint-config/graphql` is for GraphQL clients that use [Apollo Client](https://www.apollographql.com/docs/react) and servers that build their schema with [Pothos](https://pothos-graphql.dev). It only enables custom rules. The client rules only check `graphql(...)` documents and Apollo `refetchQueries`, and the server rule only checks Pothos `builder` calls, so the same preset works in both packages.

```ts
import base from '@taito/oxlint-config';
import graphql from '@taito/oxlint-config/graphql';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [base, graphql],
  env: base.env,
});
```

`graphql-no-description` assumes an internal API, where code comments document the schema. For a public API, turn it off:

```ts
rules: {
  'taito/graphql-no-description': 'off',
}
```

## Custom rules

| Rule                                                                           | Side   | Fix |
| ------------------------------------------------------------------------------ | ------ | --- |
| [`graphql-no-typename-selection`](#taitographql-no-typename-selection)         | client |     |
| [`graphql-no-string-refetch-queries`](#taitographql-no-string-refetch-queries) | client |     |
| [`graphql-no-description`](#taitographql-no-description)                       | server | ✓   |

### `taito/graphql-no-typename-selection`

Disallows `__typename` in `graphql(...)` documents. Apollo Client adds it to every selection set automatically.

**Bad**

```ts
export const userQuery = graphql(`
  query User($id: ID!) {
    user(id: $id) {
      __typename
      id
      name
    }
  }
`);
```

**Good**

```ts
export const userQuery = graphql(`
  query User($id: ID!) {
    user(id: $id) {
      id
      name
    }
  }
`);
```

### `taito/graphql-no-string-refetch-queries`

Requires query documents instead of operation name strings in Apollo's `refetchQueries`. A string such as `'Tasks'` is not type-checked, so renaming or removing the query silently stops the refetch. The rule also follows a `const` array passed as `refetchQueries`.

**Bad**

```ts
await createTask({
  variables: { input },
  refetchQueries: ['Tasks', 'TaskAssignees'],
});
```

**Good**

```ts
await createTask({
  variables: { input },
  refetchQueries: [TasksQuery, TaskAssigneesQuery],
});
```

### `taito/graphql-no-description`

Disallows `description` options in Pothos schema builders (`builder.*`, field builders and enum values). Use it for internal APIs, where code comments are the better place for documentation. Fixable.

**Bad**

```ts
builder.objectType(User, {
  description: 'A person who can sign in.',
  fields: t => ({
    name: t.exposeString('name', { description: 'Full name.' }),
  }),
});
```

**Good**

```ts
// A person who can sign in.
builder.objectType(User, {
  fields: t => ({
    name: t.exposeString('name'),
  }),
});
```

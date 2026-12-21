# Documentation

## Presets

| Preset                      | Import                            |
| --------------------------- | --------------------------------- |
| [Base](base.md)             | `@taito/oxlint-config`            |
| [Node.js](node.md)          | `@taito/oxlint-config/node`       |
| [React](react.md)           | `@taito/oxlint-config/react`      |
| [Vitest](vitest.md)         | `@taito/oxlint-config/vitest`     |
| [Playwright](playwright.md) | `@taito/oxlint-config/playwright` |
| [Lingui](lingui.md)         | `@taito/oxlint-config/lingui`     |
| [Panda CSS](panda.md)       | `@taito/oxlint-config/panda`      |
| [GraphQL](graphql.md)       | `@taito/oxlint-config/graphql`    |

## Custom rules

Every rule in the `taito` plugin. **Enabled in** names the preset that turns the rule on. Opt-in rules are off until you enable them in your own config.

| Rule                                                                                                                    | Enabled in | Fix | What it checks                                                          |
| ----------------------------------------------------------------------------------------------------------------------- | ---------- | --- | ----------------------------------------------------------------------- |
| [`graphql-no-description`](graphql.md#taitographql-no-description)                                                      | graphql    | ✓   | No `description` options in Pothos schema builders.                     |
| [`graphql-no-string-refetch-queries`](graphql.md#taitographql-no-string-refetch-queries)                                | graphql    |     | Query documents instead of name strings in `refetchQueries`.            |
| [`graphql-no-typename-selection`](graphql.md#taitographql-no-typename-selection)                                        | graphql    |     | No `__typename` in `graphql(...)` documents.                            |
| [`helpers-after-main`](node.md#taitohelpers-after-main)                                                                 | opt-in     |     | Helper functions after the tests or the main export.                    |
| [`lingui-no-module-scope-trans`](lingui.md#taitolingui-no-module-scope-trans)                                           | lingui     |     | No `<Trans>` outside a function.                                        |
| [`no-chained-type-assertions`](base.md#taitono-chained-type-assertions)                                                 | base       |     | No `as unknown as T`.                                                   |
| [`no-infinite-for-loop`](base.md#taitono-infinite-for-loop)                                                             | base       |     | No `for (;;)` loops without a condition.                                |
| [`no-manual-shape-validation`](base.md#taitono-manual-shape-validation)                                                 | base       |     | Schema validation instead of hand-written shape checks on unknown data. |
| [`no-object-parameters`](base.md#taitono-object-parameters)                                                             | base       |     | No broad `object` parameter types.                                      |
| [`no-positional-func-args`](base.md#taitono-positional-func-args)                                                       | base       |     | An object parameter instead of many or same-typed positional ones.      |
| [`no-redundant-calc`](base.md#taitono-redundant-calc)                                                                   | base       |     | No `calc()` around a single value.                                      |
| [`no-ssr-guards`](react.md#taitono-ssr-guards)                                                                          | react      |     | No `typeof window` guards in client-rendered code.                      |
| [`panda-no-border-box`](panda.md#taitopanda-no-border-box)                                                              | panda      |     | No `boxSizing: 'border-box'`.                                           |
| [`panda-no-token-css-variables`](panda.md#taitopanda-no-token-css-variables)                                            | panda      |     | Token syntax instead of generated CSS variables.                        |
| [`panda-prefer-combined-properties`](panda.md#taitopanda-prefer-combined-properties)                                    | panda      | ✓   | `boxSize`, `paddingBlock`, ... instead of equal per-side values.        |
| [`panda-prefer-text-style`](panda.md#taitopanda-prefer-text-style)                                                      | panda      |     | `textStyle` instead of `fontSize`.                                      |
| [`react-lazy-load-dialogs`](react.md#taitoreact-lazy-load-dialogs)                                                      | react      |     | Dialogs lazy-loaded with `loadable` or `lazy`.                          |
| [`react-no-function-deps-in-effect`](react.md#taitoreact-no-function-deps-in-effect)                                    | react      |     | No functions in `useEffect` dependency arrays.                          |
| [`readability-padding-around-control-flow`](base.md#taitoreadability-padding-around-control-flow)                       | base       | ✓   | Blank lines around multiline `if`, `for`, `switch`, ...                 |
| [`readability-padding-around-function`](base.md#taitoreadability-padding-around-function)                               | base       | ✓   | Blank lines around functions and methods.                               |
| [`readability-padding-around-multiline-statement`](base.md#taitoreadability-padding-around-multiline-statement)         | base       | ✓   | Blank lines around other multiline statements.                          |
| [`readability-padding-around-multiline-variable`](base.md#taitoreadability-padding-around-multiline-variable)           | base       | ✓   | Blank lines around multiline variable declarations.                     |
| [`readability-padding-between-jsx-siblings`](react.md#taitoreadability-padding-between-jsx-siblings)                    | react      | ✓   | A blank line after multiline JSX children.                              |
| [`readability-padding-between-top-level-declarations`](base.md#taitoreadability-padding-between-top-level-declarations) | base       | ✓   | Blank lines between top-level declarations.                             |
| [`readability-padding-no-extra-empty-lines`](base.md#taitoreadability-padding-no-extra-empty-lines)                     | base       | ✓   | No double blank lines or blank lines at block edges.                    |
| [`require-disable-reason`](base.md#taitorequire-disable-reason)                                                         | base       |     | A reason after `--` in disable comments.                                |
| [`tanstack-router-no-route-imports`](react.md#taitotanstack-router-no-route-imports)                                    | opt-in     |     | No static imports from route modules.                                   |

Rules that are not official yet are in [`drafts/`](../drafts/README.md).

## Guides

- [Contributing](contributing.md): set up the repository, and add or change rules and presets.
- [Releasing](releasing.md): publish a new version to npm.

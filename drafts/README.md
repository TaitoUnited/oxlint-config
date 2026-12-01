# Drafts

Rules that are not official yet. Drafts live only in this repository: they are not published to npm, registered in the `taito` plugin or enabled by any preset. Use them to share a rule early, try it in real projects and refine it before it becomes official.

There are two stages:

1. **Idea.** A rule described in words in [`ideas.md`](ideas.md): what it would check, why, and what makes it tricky. No code needed.
2. **Draft rule.** A working rule in `drafts/rules/<rule-name>/`, with tests and a README. It may still be too specific to one project, noisy or unsettled.

When a draft is general enough, [promote it](#promoting-a-draft) to `plugin/rules/`.

## Draft rules

| Rule                                                                       | Why it is a draft                                             |
| -------------------------------------------------------------------------- | ------------------------------------------------------------- |
| [`graphql-mutation-returns-entity`](rules/graphql-mutation-returns-entity) | Only runs in `*.resolver.ts` files.                           |
| [`no-internal-test-mocks`](rules/no-internal-test-mocks)                   | Its package lists and test file naming come from one project. |
| [`panda-no-pointer-cursor`](rules/panda-no-pointer-cursor)                 | A house style that not every project shares.                  |
| [`react-no-redundant-stack`](rules/react-no-redundant-stack)               | Assumes one project's `Stack` component API.                  |

## Adding a draft

1. Create `drafts/rules/<rule-name>/rule.js`, `rule.test.js` and `README.md`. Write the rule and tests as in [Adding a rule](../docs/contributing.md#adding-a-rule), but import the shared helpers from `../../../plugin/utils/`. The README describes the rule with **Bad**/**Good** examples and says why it is a draft.
2. Register the rule in [`index.js`](index.js) and add it to the table above.
3. Run `npm run verify`. Draft tests run with the rest of the suite.

## Trying a draft in a project

Clone this repository next to the project, and register the drafts plugin in the project's `oxlint.config.ts`:

```ts
export default defineConfig({
  extends: [base],
  env: base.env,
  jsPlugins: [
    {
      name: 'taito-drafts',
      specifier: new URL('../oxlint-config/drafts/index.js', import.meta.url)
        .href,
    },
  ],
  rules: {
    'taito-drafts/react-no-redundant-stack': 'warn',
  },
});
```

Use `warn` and keep this in a local branch: the path only exists on machines that have the clone.

## Promoting a draft

1. Move the folder to `plugin/rules/<rule-name>/`, and change the helper imports back to `../../utils/`.
2. Move the rule from [`index.js`](index.js) to [`plugin/index.js`](../plugin/index.js), and remove it from the table above.
3. Move the README content into the docs of the matching preset in [`docs/`](../docs), as a ``### `taito/<rule-name>` `` section. Add it to the [rule index](../docs/README.md) too.
4. Enable it in a preset or document it as opt-in, add a preset test if needed, and add a `CHANGELOG.md` entry. Enabling a rule in a preset is a breaking change.

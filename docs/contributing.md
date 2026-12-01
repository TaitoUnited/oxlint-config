# Contributing

Thanks for improving the shared lint setup. Any Taito United developer can propose a new rule, change a preset or fix a false positive. This guide covers the whole path from an idea to a merged pull request.

- [Before you start](#before-you-start)
- [Setup](#setup)
- [Workflow](#workflow)
- [Repository layout](#repository-layout)
- [Adding a rule](#adding-a-rule)
- [Writing a good rule](#writing-a-good-rule)
- [Testing rules](#testing-rules)
- [Documenting a rule](#documenting-a-rule)
- [Changing presets](#changing-presets)
- [Upgrading Oxlint and plugins](#upgrading-oxlint-and-plugins)

## Before you start

Pick the smallest step that fits your idea:

| You have                                          | Do this                                                                                               |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| An idea, but no code                              | Describe it in [`drafts/ideas.md`](../drafts/ideas.md).                                               |
| A working rule that fits one project, or is noisy | Add it as a [draft rule](../drafts/README.md) and try it in real projects.                            |
| A rule that is useful in most Taito projects      | Add it to the plugin, as described in [Adding a rule](#adding-a-rule).                                |
| A false positive or a bug in a rule               | Add a failing test case to the rule's `rule.test.js`, then fix the rule.                              |
| A built-in Oxlint rule to turn on or off          | Change the preset in [`configs/`](../configs), as described in [Changing presets](#changing-presets). |

Enabling a rule in a preset affects every project that upgrades, so a new error-level rule should be worth fixing in existing code. Run it against one or two real projects first and mention the results in the pull request.

## Setup

```sh
nvm use        # Node.js version from .nvmrc
npm ci
npm run verify # lint + format check + tests
```

| Script                            | What it does                                                                            |
| --------------------------------- | --------------------------------------------------------------------------------------- |
| `npm run lint` / `lint:fix`       | Lints this repository with its own presets ([`oxlint.config.ts`](../oxlint.config.ts)). |
| `npm run format` / `format:check` | Formats with oxfmt.                                                                     |
| `npm test` / `test:watch`         | Runs rule unit tests and preset contract tests with Vitest.                             |
| `npm run verify`                  | Runs everything that CI runs.                                                           |
| `npm run pack:check`              | Lists the files that `npm publish` would include.                                       |
| `npm run release`                 | Publishes a new version with np. See [releasing.md](releasing.md).                      |

Install the [Oxc VS Code extension](https://marketplace.visualstudio.com/items?itemName=oxc.oxc-vscode) to see lint and format results while editing.

## Workflow

1. Create a branch from `main`.
2. Make the change, with tests, docs and a [`CHANGELOG.md`](../CHANGELOG.md) entry under `Unreleased`.
3. Run `npm run verify`.
4. Commit with a [Conventional Commits](https://www.conventionalcommits.org) message, for example `feat: add panda-no-raw-colors rule`, `fix: ignore type imports in no-ssr-guards` or `docs: clarify helpers-after-main options`.
5. Open a pull request. CI runs `npm run verify` on Node.js 22.18, 24 and 26.

Maintainers publish releases. See [releasing.md](releasing.md).

### Pull request checklist

- [ ] `npm run verify` passes.
- [ ] New or changed rules have `valid` and `invalid` test cases, including the false positives you considered.
- [ ] Docs are updated: the rule section with **Bad**/**Good** examples, the preset's rule table and the [rule index](README.md).
- [ ] `CHANGELOG.md` has an entry under `Unreleased`. A rule that is new in a preset, or stricter, is marked as breaking.
- [ ] For a rule enabled in a preset: tried on a real project, with the number of reports mentioned in the pull request.

## Repository layout

```text
configs/                     Presets, one plain JS object per export
  base.js                    Built-in rules for every project, plus taito base rules
  node.js react.js ...       Additional presets
  utils.js                   JS plugin resolution helpers
  *.d.ts                     Hand-written types for the exports
plugin/
  index.js                   The `taito` JS plugin (rule registry)
  rules/<rule>/rule.js       Rule implementation
  rules/<rule>/rule.test.js  RuleTester unit tests
  utils/                     Shared AST, spacing and Panda helpers
drafts/
  README.md                  How drafts work, and how to try and promote them
  ideas.md                   Rule ideas that are not implemented yet
  index.js                   The unpublished `taito-drafts` plugin
  rules/<rule>/              Draft rules, with tests and a README
test/
  presets.test.js            Runs the real Oxlint CLI against fixtures through the presets
  plugin.test.js             Rule registry, unit test and documentation drift checks
docs/
  README.md                  Index of presets and custom rules
  <preset>.md                Preset docs: built-in rule highlights, and custom rules
                             with Bad/Good examples
  contributing.md            This guide
  releasing.md               How to publish a new version
```

The package ships plain ESM JavaScript without a build step. Oxlint loads `oxlint.config.ts` and JS plugins with Node.js, and Node.js does not strip types from files in `node_modules`, so published code must be JavaScript. Types for the exports are hand-written `.d.ts` files.

## Adding a rule

1. **Create** `plugin/rules/<rule-name>/rule.js`:

   ```js
   import { createRule } from '../../utils/utils.js';

   export const rule = createRule({
     meta: {
       type: 'problem', // or 'suggestion' | 'layout'
       docs: { description: 'Disallow something specific.' },
       schema: [], // JSON schema for options; [] when the rule takes none
       messages: {
         someMessage: 'Explain what is wrong and what to do instead.',
       },
     },
     create(context) {
       return {
         CallExpression(node) {
           context.report({ node, messageId: 'someMessage' });
         },
       };
     },
   });
   ```

   The rule API is ESLint-compatible. The [Oxlint JS plugin docs](https://oxc.rs/docs/guide/usage/linter/js-plugins.html) list what is supported. JS plugins have no type information, so match syntax and imports, not types. Look in [`plugin/utils/`](../plugin/utils) before writing a helper; it already resolves identifiers, member names, imports and blank lines.

2. **Name** it by what it applies to:

   | Applies to                   | Prefix                                                                     | Example                               |
   | ---------------------------- | -------------------------------------------------------------------------- | ------------------------------------- |
   | One library                  | The library: `react-`, `lingui-`, `panda-`, `graphql-`, `tanstack-router-` | `graphql-no-description`              |
   | Blank lines                  | `readability-padding-`                                                     | `readability-padding-around-function` |
   | Any JavaScript or TypeScript | None                                                                       | `no-chained-type-assertions`          |

   Users enable it as `taito/<rule-name>`.

3. **Register** it in [`plugin/index.js`](../plugin/index.js). Keep the list alphabetical.
4. **Test** it in `plugin/rules/<rule-name>/rule.test.js`. See [Testing rules](#testing-rules).
5. **Document** it. See [Documenting a rule](#documenting-a-rule).
6. **Decide** where it belongs:
   - **Generally applicable:** enable it in the matching preset in [`configs/`](../configs), and add a valid and an invalid case to [`test/presets.test.js`](../test/presets.test.js).
   - **Depends on a project's architecture or libraries:** keep it opt-in. Make paths, module names and file patterns configurable through options, with the [Taito full-stack template](https://github.com/TaitoUnited/full-stack-template) conventions as defaults.
7. **Add** a `CHANGELOG.md` entry under `Unreleased`.

`test/plugin.test.js` fails if a rule folder is not registered, has no `rule.test.js` or has no docs section.

## Writing a good rule

- **One concern per rule.** Users turn rules off one at a time, so unrelated checks belong in separate rules.
- **Avoid false positives.** A rule that is often wrong gets disabled everywhere. When unsure, report less.
- **Explain the fix in the message.** Say what is wrong, why it matters and what to write instead, in one or two sentences.
- **Nothing project-specific.** No hard-coded paths, component names or file naming conventions without an option to change them. If a rule only makes sense for one project, keep it as a [draft](../drafts/README.md).
- **Fix only when it is safe.** Add an autofix (`meta.fixable`) only when the result is always correct. Otherwise, explain the fix in the message.
- **Options as regex strings.** Patterns are JavaScript regular expression sources, matched against the full file path or import source. Document the defaults.

## Testing rules

### Unit tests

Rules are unit tested with Oxlint's ESLint-compatible `RuleTester`, which runs through Vitest:

```js
import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { rule } from './rule.js';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: { lang: 'ts' }, // 'tsx' for JSX
    sourceType: 'module',
  },
});

ruleTester.run('my-rule', rule, {
  valid: ['const ok = 1;', { code: '...', options: [{ someOption: true }] }],
  invalid: [
    {
      code: 'const bad = 1;',
      filename: '/repo/src/user.service.ts', // for filename-dependent rules
      output: null, // or the expected autofix output
      errors: [{ messageId: 'someMessage' }],
    },
  ],
});
```

Cover the false positives you thought about as `valid` cases, and test every option. Run one rule's tests with `npx vitest plugin/rules/<rule-name>`.

### Preset contract tests

[`test/presets.test.js`](../test/presets.test.js) creates a temporary project, writes an `oxlint.config.ts` that imports the presets by package name (`@taito/oxlint-config/react`, through the package's own `exports`) and runs the real Oxlint CLI. These tests cover what unit tests cannot:

- presets resolve and load their JS plugins;
- rules are enabled with the intended severity;
- type-aware linting works;
- overrides such as default exports in config files apply.

Use them when you change presets, `package.json` `exports` or plugin resolution. They are slower because each case runs the CLI with the type-aware backend.

### Trying the package in a real project

```sh
npm pack                               # creates taito-oxlint-config-<version>.tgz
cd ../some-project
npm install --save-dev ../oxlint-config/taito-oxlint-config-<version>.tgz
npx oxlint
```

`npm link` also works, but then `oxlint` and the ESLint plugins resolve from this repository's `node_modules`. To try a single rule without packing, load it as a [draft](../drafts/README.md#trying-a-draft-in-a-project).

## Documenting a rule

Each rule has a section in the docs of the preset that enables it, or for an opt-in rule, of the preset it relates to. Use this shape:

````md
### `taito/<rule-name>`

What the rule reports and why, in two or three sentences. Mention what it allows on purpose. Say "Fixable." if it has an autofix.

**Bad**

```ts
// A short, realistic example that the rule reports.
```

**Good**

```ts
// The same example, fixed.
```

| Option       | Default | Description      |
| ------------ | ------- | ---------------- |
| `someOption` | `true`  | What it changes. |
````

- Add the rule to the preset doc's rule table and to the [rule index](README.md).
- For a rule that depends on the file name, put `<!-- filename: src/user/user.service.ts -->` above **Bad**.
- If oxfmt would reformat a **Bad** example and hide the problem, such as extra blank lines, put `<!-- prettier-ignore -->` above its code block.
- Keep examples small and realistic, and make sure the **Good** example passes every rule in the preset.

## Changing presets

- Keep each preset self-contained. If it uses `taito/*` rules, add `taitoPlugin` to its `jsPlugins`. Add third-party JS plugins to `dependencies` with an exact version, and load them with `resolvePlugin()`, which resolves them from this package's location.
- Set `env` in the preset for consumers to spread, because Oxlint ignores `env` in extended configs.
- A rule's options are replaced, not merged, when several presets configure the same rule. If two presets need the same rule, as `react` and `lingui` do with `no-restricted-imports`, export the entries and compose them.
- Enabling a rule or making it stricter is a breaking change for consumers. Mark it in the changelog.
- Update the **Built-in rules** highlights in the preset's doc when a change is worth knowing about.

## Upgrading Oxlint and plugins

Dependencies use exact versions (`save-exact=true` in [`.npmrc`](../.npmrc)). Only `peerDependencies` use ranges.

1. Bump `oxlint`, `oxfmt` and `tsrs` in `devDependencies`, and the `peerDependencies` ranges if needed. Update the ESLint plugins in `dependencies` the same way.
2. Run `npm run verify`. Renamed or removed rules make the preset tests fail with a configuration error.
3. Check the [Oxlint changelog](https://github.com/oxc-project/oxc/blob/main/apps/oxlint/CHANGELOG.md) for new rules worth enabling.

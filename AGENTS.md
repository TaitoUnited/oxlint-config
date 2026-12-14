# AGENTS.md

Guidance for AI coding agents working in this repository. Humans: see [docs/contributing.md](docs/contributing.md), which has the full details.

## What this is

`@taito/oxlint-config`: shared [Oxlint](https://oxc.rs/docs/guide/usage/linter.html) presets (`configs/`) and the `taito` JS plugin with custom rules (`plugin/`). Plain ESM JavaScript, no build step. Published to npm manually by a maintainer.

## Commands

```sh
npm run verify                       # lint + format check + all tests; run before finishing
npm run lint:fix && npm run format   # fix lint and formatting
npx vitest plugin/rules/<rule-name>  # one rule's unit tests
npm run pack:check                   # files that would be published
```

## Where things are

- `configs/<preset>.js`: presets. `configs/*.d.ts`: hand-written types for the exports.
- `plugin/rules/<rule-name>/rule.js` and `rule.test.js`: one folder per rule. `plugin/index.js` registers them alphabetically.
- `plugin/utils/`: shared AST, spacing and Panda helpers. Reuse them.
- `docs/<preset>.md`: each rule's docs, under a ``### `taito/<rule-name>` `` heading. `docs/README.md`: index of all rules.
- `drafts/`: unpublished draft rules and rule ideas. Not part of the package.
- `test/presets.test.js`: runs the real Oxlint CLI through the presets. `test/plugin.test.js`: registry and docs drift checks.

## Rules for changes

- **Never publish.** Do not run `npm publish`, `npm run release` or `np`.
- **JavaScript only** in `configs/` and `plugin/`. Node.js does not strip types in `node_modules`.
- **Exact versions.** `dependencies` and `devDependencies` are pinned exactly (`save-exact=true`). `peerDependencies` stay ranges.
- **A new rule needs all of:** `rule.js`, `rule.test.js`, registration in `plugin/index.js`, a docs section with **Bad**/**Good** examples, a row in the preset doc's table and in `docs/README.md`, and a `CHANGELOG.md` entry under `Unreleased`. See [Adding a rule](docs/contributing.md#adding-a-rule).
- **Rule names:** prefix library-specific rules (`react-`, `lingui-`, `panda-`, `graphql-`, `tanstack-router-`), blank-line rules with `readability-padding-`, generic rules with nothing.
- **No project-specific details** in rules: make paths, module names and file patterns options. Project-specific or unproven rules go to `drafts/`.
- **Regex options** are JavaScript regex source strings matched against the full file path or import source.
- **Enabling a rule in a preset is not a breaking change.** Almost every rule change causes new lint errors, so list it under `Added` or `Changed` in the changelog, not as breaking.
- **Docs are not tested** beyond the heading drift check. Do not add tests for docs.
- Commit messages use [Conventional Commits](https://www.conventionalcommits.org) (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`). Commit or push only when asked.

## Oxlint behavior to keep in mind

- `env`, `ignorePatterns` and `options.reportUnusedDisableDirectives` are only read from the root config, not from `extends`.
- When several configs set the same rule, its options are replaced, not merged.
- JS plugin rules have no type information. Match syntax and imports.

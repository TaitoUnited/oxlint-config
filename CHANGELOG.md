# Changelog

All notable changes to this package are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the package follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html). New lint errors are expected in any release, so enabling or tightening a rule in a preset is not a breaking change.

## [Unreleased]

## [0.3.0] - 2026-12-21

### Added

- `taito/no-manual-shape-validation`, enabled in the base preset. It reports hand-written shape checks on `unknown` data, such as `isRecord` type guards, `typeof x === 'object' && x !== null` and `'key' in value`, and points to a TypeBox, Valibot or Zod schema instead. Expect new errors in code that validates `unknown`, `JSON.parse()` or `response.json()` results by hand.

## [0.2.0] - 2026-12-14

### Added

- `taito/no-infinite-for-loop`, enabled in the base preset. It reports `for` loops without a condition, such as `for (;;)`.
- Vitest preset: enabled Oxlint's `vitest/padding-around-after-all-blocks`, `padding-around-after-each-blocks`, `padding-around-before-all-blocks`, `padding-around-before-each-blocks`, `padding-around-describe-blocks` and `padding-around-test-blocks`. They require a blank line around `describe`, test and hook calls, also single-line ones, and fix it automatically.

### Changed

- The presets need Oxlint 1.96.0 or later (`oxlint` peer `^1.96.0`, was `^1.94.0`). Older versions reject the Vitest padding rules as unknown.

## [0.1.0] - 2026-12-01

### Added

- Presets: base, `node`, `react`, `vitest`, `playwright`, `lingui`, `panda` and `graphql`.
- The `taito` JS plugin with 25 custom rules. See the [docs](docs).

[Unreleased]: https://github.com/TaitoUnited/oxlint-config/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/TaitoUnited/oxlint-config/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/TaitoUnited/oxlint-config/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/TaitoUnited/oxlint-config/releases/tag/v0.1.0

# Changelog

All notable changes to this package are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the package follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html). New lint errors are expected in any release, so enabling or tightening a rule in a preset is not a breaking change.

## [Unreleased]

### Added

- `taito/no-infinite-for-loop`, enabled in the base preset. It reports `for` loops without a condition, such as `for (;;)`.

## [0.1.0] - 2026-12-01

### Added

- Presets: base, `node`, `react`, `vitest`, `playwright`, `lingui`, `panda` and `graphql`.
- The `taito` JS plugin with 25 custom rules. See the [docs](docs).

[Unreleased]: https://github.com/TaitoUnited/oxlint-config/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/TaitoUnited/oxlint-config/releases/tag/v0.1.0

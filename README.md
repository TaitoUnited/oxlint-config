<p align='center'>
  <img src="assets/taito-oxlint-config.png" alt="Taito oxlint config hero image"/>
</p>

<div align="center" >
  &middot;
  <i>Shared oxlint configuration and custom lint rules for Taito United's JS/TS projects</i>
  &middot;
  <br/>
  <br/>
</div>

- 📐 **Strict, type-aware defaults.** More than 350 built-in Oxlint rules across the `eslint`, `typescript`, `unicorn`, `import`, `oxc` and `promise` plugins, with type-aware rules turned on.
- 🧩 **Composable presets.** Combine a base preset with presets for Node.js, React, Vitest, Playwright, Lingui, Panda CSS and GraphQL.
- 🛠 **Custom rules.** The `taito` plugin ships 25 rules for readable spacing, safer function signatures, React effects and common project conventions. See the [rule index](docs/README.md).

## Quick start

**1. Install** the config, Oxlint and a type-aware backend:

```sh
npm install --save-dev @taito/oxlint-config oxlint tsrs
```

**2. Create** `oxlint.config.ts` in the package root:

```ts
import base from '@taito/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [base],
  env: base.env,
  options: { reportUnusedDisableDirectives: 'error' },
});
```

**3. Lint:**

```sh
npx oxlint        # report problems
npx oxlint --fix  # also apply fixes
```

Then add the [presets](#presets) for your stack. For the editor, install the [Oxc VS Code extension](https://marketplace.visualstudio.com/items?itemName=oxc.oxc-vscode) (also on Open VSX). It finds `oxlint.config.ts` automatically.

### Requirements

- **Node.js 22.18+**, the first 22.x release that loads `oxlint.config.ts`.
- **Oxlint 1.94+**.
- **A type-aware backend.** The presets turn on [type-aware rules](https://oxc.rs/docs/guide/usage/linter/type-aware.html), which run in a separate backend. Install one of:

  | Backend                                                   | Package           | Based on       |
  | --------------------------------------------------------- | ----------------- | -------------- |
  | [tsrs](https://github.com/oxc-project/tsrs) (recommended) | `tsrs`            | TypeScript 7.1 |
  | [tsgolint](https://github.com/oxc-project/tsgolint)       | `oxlint-tsgolint` | TypeScript 7.0 |

  Install only one: Oxlint uses `tsrs` whenever it is installed. Neither backend needs `typescript`.

> [!WARNING]
> **React projects with TypeScript 7 need TypeScript 6 installed next to it.** The `react` preset's [ESLint React](https://eslint-react.xyz) plugins load the TypeScript 6 API through `@typescript-eslint`, and TypeScript 7.0 has no such API, so Oxlint fails to load them when `typescript` is 7.0. [Run the two side by side](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/#running-side-by-side-with-typescript-6.0): `typescript` points to the 6.0 API package, and `npx tsc` still runs TypeScript 7. See the [React preset docs](docs/react.md#typescript-7). The other presets work with TypeScript 7 as is.

## Presets

Extend the base preset first, then the presets for your stack.

| Import                            | Use it for                                                                                                                   | Docs                             |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| `@taito/oxlint-config`            | Every project. Core, TypeScript (type-aware), `import`, `unicorn`, `oxc`, `promise` and readability rules.                   | [Base](docs/base.md)             |
| `@taito/oxlint-config/node`       | Servers, workers and scripts that run on Node.js.                                                                            | [Node.js](docs/node.md)          |
| `@taito/oxlint-config/react`      | Client-rendered React apps that use React Compiler, including `jsx-a11y` and [ESLint React](https://eslint-react.xyz) rules. | [React](docs/react.md)           |
| `@taito/oxlint-config/vitest`     | Projects tested with Vitest.                                                                                                 | [Vitest](docs/vitest.md)         |
| `@taito/oxlint-config/playwright` | Playwright end-to-end test packages.                                                                                         | [Playwright](docs/playwright.md) |
| `@taito/oxlint-config/lingui`     | React apps localized with Lingui. Extend it **after** `react`.                                                               | [Lingui](docs/lingui.md)         |
| `@taito/oxlint-config/panda`      | Projects styled with Panda CSS.                                                                                              | [Panda CSS](docs/panda.md)       |
| `@taito/oxlint-config/graphql`    | GraphQL clients that use Apollo Client and servers that use Pothos.                                                          | [GraphQL](docs/graphql.md)       |

Each preset's docs list the built-in rules it enables and explain its custom `taito/*` rules with **Bad** and **Good** examples. The [rule index](docs/README.md) lists every custom rule in one table.

## Examples

### Server

```ts
import base from '@taito/oxlint-config';
import node from '@taito/oxlint-config/node';
import vitest from '@taito/oxlint-config/vitest';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [base, node, vitest],
  env: { ...base.env, ...node.env },
  ignorePatterns: ['build'],
});
```

### React client

```ts
import base from '@taito/oxlint-config';
import lingui from '@taito/oxlint-config/lingui';
import panda from '@taito/oxlint-config/panda';
import react from '@taito/oxlint-config/react';
import vitest from '@taito/oxlint-config/vitest';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [base, react, lingui, panda, vitest],
  env: { ...base.env, ...react.env },
  ignorePatterns: ['build', 'src/locales', 'styled-system'],
});
```

### Playwright

```ts
import base from '@taito/oxlint-config';
import playwright from '@taito/oxlint-config/playwright';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [base, playwright],
  env: { ...base.env, ...playwright.env },
});
```

## Customizing

### Rules, overrides and opt-in rules

Configs are merged from first to last, and your own config always wins. Add rules, overrides and opt-in rules next to `extends`:

```ts
export default defineConfig({
  extends: [base, node],
  env: { ...base.env, ...node.env },
  rules: {
    // Fastify hooks are async but often do not await anything.
    'typescript/require-await': 'off',
    // Opt-in Taito rules with project-specific options.
    'taito/helpers-after-main': [
      'error',
      {
        moduleFilePattern: String.raw`\.(service|repository)\.ts$`,
        mainExportPattern: String.raw`(Service|Repository)$`,
      },
    ],
  },
});
```

Opt-in rules are off by default because they depend on a project's architecture or libraries. Each preset's docs list the opt-in rules related to it, and their defaults follow the [Taito full-stack template](https://github.com/TaitoUnited/full-stack-template). Regex options are JavaScript regular expression sources written as strings, so use `String.raw` to avoid double escaping.

### Using the plugin without a preset

Every preset that uses `taito/*` rules registers the `taito` plugin. Without a preset, register it yourself:

```ts
export default defineConfig({
  jsPlugins: [
    {
      name: 'taito',
      specifier: import.meta.resolve('@taito/oxlint-config/plugin'),
    },
  ],
  rules: { 'taito/no-chained-type-assertions': 'error' },
});
```

### Extending a preset's rule options

A rule's options are replaced, not merged. For example, if you configure `no-restricted-imports` yourself, include the restrictions from the presets that you want to keep. The React preset exports them as `reactRestrictedImports`:

```ts
import react, { reactRestrictedImports } from '@taito/oxlint-config/react';

export default defineConfig({
  extends: [base, react],
  env: { ...base.env, ...react.env },
  rules: {
    'no-restricted-imports': [
      'error',
      ...reactRestrictedImports,
      {
        name: 'sonner',
        importNames: ['toast'],
        message: 'Use the toast helper from the UI kit.',
      },
    ],
  },
});
```

## Things to know

- **Spread every preset's `env` into your config.** Oxlint reads `env` and `ignorePatterns` only from the root config, not from configs in `extends`.
- **Set `reportUnusedDisableDirectives` yourself.** It reports `oxlint-disable` comments that no longer suppress anything, so stale exceptions get cleaned up. Oxlint only reads it from the root config, so a preset cannot set it for you.
- **Options are replaced, not merged.** Configuring a rule that a preset also configures replaces the preset's options. See [Customizing](#customizing).
- **Extend `lingui` after `react`.** Both configure `no-restricted-imports`, and `lingui` repeats and extends the React entries.
- **Explain every disabled rule.** The base preset requires a reason after `--`: `// oxlint-disable-next-line no-console -- CLI output`.

## Contributing

Taito United developers are welcome to add and change rules. Start with the [contributing guide](docs/contributing.md). Rule ideas and unofficial draft rules live in [`drafts/`](drafts/README.md), and [docs/releasing.md](docs/releasing.md) explains how to publish a new version.

## License

[MIT](LICENSE)

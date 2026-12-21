// @vitest-environment node

import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { rule } from './rule.js';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: { lang: 'tsx' },
    sourceType: 'module',
  },
});

const genericHint = 'Use a schema validator such as TypeBox, Valibot or Zod.';

ruleTester.run('no-manual-shape-validation', rule, {
  valid: [
    // Guards that only call a schema check.
    `
      import { Value } from 'typebox/value';
      function isNode(value: unknown): value is Node {
        return Value.Check(NodeSchema, value);
      }
    `,
    `
      import { Value } from '@sinclair/typebox/value';
      const isNode = (value: unknown): value is Node => Value.Check(NodeSchema, value);
    `,
    `
      import { TypeCompiler } from '@sinclair/typebox/compiler';
      const compiled = TypeCompiler.Compile(NodeSchema);
      function isNode(value: unknown): value is Node {
        return compiled.Check(value);
      }
    `,
    `
      import { Compile } from 'typebox/compile';
      const compiled = Compile(NodeSchema);
      const isNode = (value: unknown): value is Node => compiled.Check(value);
    `,
    `
      import * as v from 'valibot';
      function isNode(value: unknown): value is Node {
        return v.is(NodeSchema, value);
      }
    `,
    `
      import { is } from 'valibot';
      const isNode = (value: unknown): value is Node => is(NodeSchema, value);
    `,
    `
      import { z } from 'zod';
      function isNode(value: unknown): value is Node {
        return NodeSchema.safeParse(value).success;
      }
    `,
    `
      import { NodeSchema } from './schemas';
      function isNode(value: unknown): value is Node {
        return NodeSchema.safeParse(value).success;
      }
    `,
    `
      import * as v from 'valibot';
      function assertNode(value: unknown): asserts value is Node {
        v.assert(NodeSchema, value);
      }
    `,

    // Values with declared types are not untrusted.
    `
      function format(value: string | number) {
        return typeof value === 'string' ? value : value.toFixed(2);
      }
    `,
    `
      function getLabel(node: { label?: string | number }) {
        return typeof node.label === 'string' ? node.label : '';
      }
    `,
    `
      function describe(value: unknown) {
        if (typeof value === 'string') return value;
        return String(value);
      }
    `,
    'function isNonNullable<T>(value: T): value is NonNullable<T> { return value != null; }',

    // Untyped parameters are not traced.
    'function getName(node) { return typeof node.name === "string" ? node.name : ""; }',
    'const names = nodes.map(node => (typeof node.name === "string" ? node.name : ""));',

    // instanceof is fine.
    `
      function toMessage(error: unknown) {
        return error instanceof Error ? error.message : String(error);
      }
    `,

    // Catch parameters are allowed by default.
    `
      try {
        await readFile(path);
      } catch (error) {
        if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'ENOENT') {
          return;
        }
        throw error;
      }
    `,

    // A shadowed variable with a declared type is a different value.
    `
      function handle(value: unknown) {
        function inner(value: { type: string }) {
          return typeof value.type === 'string';
        }
        return inner;
      }
    `,

    // Calls listed in schemaCalls are accepted as schema checks.
    {
      code: `
        function isNode(value: unknown): value is Node {
          return validator.Check(value);
        }
      `,
      options: [{ schemaCalls: ['validator.Check'] }],
    },

    // Explicit TypeBox accepts compiled validators imported from elsewhere.
    {
      code: `
        import { NodeValidator } from './validators';
        const isNode = (value: unknown): value is Node => NodeValidator.Check(value);
      `,
      options: [{ schemaLibrary: 'typebox' }],
    },

    // Results of unknown calls are not traced.
    `
      const data = getData();
      if ('id' in data) console.log(data.id);
    `,

    // Guards that only check instanceof or the parameter's primitive type.
    `
      export function isGraphQLError(error: unknown): error is GraphQLErrorBase {
        return error instanceof GraphQLErrorBase;
      }
    `,
    `
      export function isValidDate(date: unknown): date is Date {
        return date instanceof Date && !Number.isNaN(date.getTime());
      }
    `,
    `
      export function isSafeId(value: unknown): value is number {
        return typeof value === 'number' && Number.isSafeInteger(value);
      }
    `,

    // instanceof narrowing gives the value a type.
    `
      function isRejectedRequestBody(error: unknown): boolean {
        if (!isMalformedRequestError(error)) return false;
        return !(error instanceof SyntaxError) || ('statusCode' in error && error.statusCode === 400);
      }
    `,
    `
      function isMissingFile(error: unknown) {
        return error instanceof Error && 'code' in error && error.code === 'ENOENT';
      }
    `,
    `
      function hasKey(value: unknown) {
        if (value instanceof Map) {
          return value.has('x');
        }
        return false;
      }
    `,

    // \`.json<T>()\` with a concrete type is typed.
    `
      const session = await testClient().get('session').json<AuthSession>();
      expect(Array.isArray(session.propertyManagementUnitAccess)).toBe(true);
    `,

    // Schema checks and specific type guards narrow the value.
    `
      declare function isUploadPlaceholderAction(value: unknown): value is UploadPlaceholderAction;
      const meta: unknown = tr.getMeta(key);
      const action = isUploadPlaceholderAction(meta) ? meta : undefined;
      if (action && 'add' in action) apply(action);
    `,
    `
      import { Value } from 'typebox/value';
      for (const line of lines) {
        const entry: unknown = JSON.parse(line);
        if (!Value.Check(requestLogSchema, entry) || !ids.has(entry.requestId)) continue;
        requestLog.hasError ||= typeof entry.level === 'number' && entry.level >= 50;
      }
    `,
    `
      import { Value } from 'typebox/value';
      function isRecord(value: unknown): value is Record<string, unknown> {
        return Value.Check(logRecordSchema, value);
      }
      function readTimestamp(line: string) {
        let entry: unknown;
        entry = JSON.parse(line);
        if (!isRecord(entry)) return;
        return typeof entry.timestamp === 'string' ? entry.timestamp : undefined;
      }
    `,

    // Object checks on values with declared types are union narrowing.
    `
      function toMessage(error: Error | object) {
        if (typeof error === 'object' && error !== null) return String(error);
      }
    `,
    `
      function isResponsiveValues<Value>(value: ResponsiveProp<Value>): value is ResponsiveValues<Value> {
        return typeof value === 'object' && value !== null && 'base' in value;
      }
    `,

    // typeof on array elements filters primitives.
    `
      function read(value: unknown) {
        return Array.isArray(value) && value.every(item => typeof item === 'string');
      }
    `,
    `
      function handleChange(nextValue: unknown) {
        return Array.isArray(nextValue)
          ? nextValue.filter((v): v is string => typeof v === 'string')
          : typeof nextValue === 'string' ? [nextValue] : [];
      }
    `,

    // Destructured properties with declared types are typed.
    `
      function read({ value }: { value: string | object }) {
        return typeof value === 'object' && value !== null ? value : undefined;
      }
    `,
    `
      type Props = { value: string | object; meta: unknown };
      function read({ value }: Props) {
        return typeof value === 'object' && value !== null ? value : undefined;
      }
    `,

    // Declaration files are skipped.
    {
      code: 'declare function isNode(value: unknown): value is Node;',
      filename: 'types.d.ts',
    },
  ],

  invalid: [
    // isRecord guards.
    {
      code: `
        function isRecord(value: unknown): value is Record<string, unknown> {
          return typeof value === 'object' && value !== null;
        }
      `,
      errors: [
        {
          messageId: 'manualTypeGuard',
          data: { hint: genericHint },
        },
      ],
    },
    {
      code: `
        const isRecord = (value: unknown): value is Record<string, unknown> =>
          typeof value === 'object' && value !== null && !Array.isArray(value);
      `,
      errors: [{ messageId: 'manualTypeGuard' }],
    },
    {
      code: `
        function isNodeList(value: unknown): value is Node[] {
          return Array.isArray(value) && value.every(isNode);
        }
      `,
      errors: [{ messageId: 'manualTypeGuard' }],
    },
    {
      code: `
        import { Value } from 'typebox/value';
        function isNode(value: unknown): value is Node {
          return Value.Check(NodeSchema, value) && typeof value.id === 'string';
        }
      `,
      errors: [{ messageId: 'manualTypeGuard' }],
    },

    // Property probes on untrusted values.
    {
      code: `
        function getType(value: unknown) {
          if (isRecord(value) && typeof value.type === 'string' && types.includes(value.type)) {
            return value.type;
          }
        }
      `,
      errors: [
        {
          messageId: 'manualPropertyProbe',
          data: { name: 'value', hint: genericHint },
        },
      ],
    },
    {
      code: `
        function getStart(value: Record<string, unknown>) {
          const start = isRecord(value.attrs) ? value.attrs.start : undefined;
          return typeof start === 'number' && Number.isInteger(start) ? start : 0;
        }
      `,
      errors: [
        {
          messageId: 'manualPropertyProbe',
          data: { name: 'value', hint: genericHint },
        },
      ],
    },
    {
      code: `
        const parsed = JSON.parse(text);
        if ('version' in parsed) console.log(parsed.version);
      `,
      errors: [
        {
          messageId: 'manualPropertyProbe',
          data: { name: 'parsed', hint: genericHint },
        },
      ],
    },
    {
      code: `
        async function load(response: Response, field: string) {
          const parsed = await response.json();
          if (typeof parsed === 'object') {
            return Reflect.get(parsed, field);
          }
        }
      `,
      errors: [
        {
          messageId: 'manualPropertyProbe',
          data: { name: 'parsed', hint: genericHint },
        },
      ],
    },
    {
      code: `
        function read(value: { [key: string]: unknown }) {
          const { attrs } = value;
          return typeof attrs === 'string' ? attrs : '';
        }
      `,
      errors: [{ messageId: 'manualPropertyProbe' }],
    },
    {
      code: `
        function read(items: unknown[]) {
          for (const item of items) {
            if (Object.hasOwn(item, 'id')) console.log(item);
          }
        }
      `,
      errors: [
        {
          messageId: 'manualPropertyProbe',
          data: { name: 'items', hint: genericHint },
        },
      ],
    },
    {
      code: `
        function read(items: unknown[]) {
          return items.map(item => typeof item.id === 'string');
        }
      `,
      errors: [{ messageId: 'manualPropertyProbe' }],
    },
    {
      code: `
        const config = readJsonFile(path);
        if (config.hasOwnProperty('port')) start(config.port);
      `,
      options: [{ untrustedSources: ['readJsonFile'] }],
      errors: [
        {
          messageId: 'manualPropertyProbe',
          data: { name: 'config', hint: genericHint },
        },
      ],
    },

    // Catch parameters when they are not allowed.
    {
      code: `
        try {
          run();
        } catch (error) {
          if ('code' in error) console.log(error.code);
        }
      `,
      options: [{ allowCatchParameters: false }],
      errors: [
        {
          messageId: 'manualPropertyProbe',
          data: { name: 'error', hint: genericHint },
        },
      ],
    },

    // Object checks on untrusted or untyped values.
    {
      code: `
        function toMessage(error) {
          if (typeof error === 'object' && error !== null) return String(error);
        }
      `,
      errors: [
        {
          messageId: 'manualObjectCheck',
          data: { name: 'error', hint: genericHint },
        },
      ],
    },
    {
      code: `
        function isFastifyValidationError(error: unknown): boolean {
          return typeof error === 'object' && error !== null && 'code' in error && error.code === 'FST_ERR_VALIDATION';
        }
      `,
      errors: [{ messageId: 'manualObjectCheck' }],
    },

    // An object check and a probe of the same value report once per function.
    {
      code: `
        function parse(text: string) {
          const data = JSON.parse(text);
          if (typeof data !== 'object' || data == null || Array.isArray(data)) return;
          return 'id' in data ? data.id : undefined;
        }
      `,
      errors: [{ messageId: 'manualObjectCheck' }],
    },
    {
      code: `
        function parse(text: string) {
          const data = JSON.parse(text);
          if (typeof data !== 'object' || data === null) return;
          return () => 'id' in data;
        }
      `,
      errors: [
        { messageId: 'manualObjectCheck' },
        { messageId: 'manualPropertyProbe' },
      ],
    },

    // Guards that probe members are still reported.
    {
      code: "function isError(value: unknown): value is Error { return value instanceof Object && 'message' in value; }",
      errors: [{ messageId: 'manualTypeGuard' }],
    },

    // A loose hand-written guard does not make the value typed.
    {
      code: `
        function isRecord(value: unknown): value is Record<string, unknown> {
          return typeof value === 'object' && value !== null;
        }
        function getText(value: unknown) {
          if (!isRecord(value)) return '';
          if (typeof value.text === 'string') return value.text;
          return '';
        }
      `,
      errors: [
        { messageId: 'manualTypeGuard' },
        { messageId: 'manualPropertyProbe' },
      ],
    },

    // \`.json<unknown>()\` stays untrusted.
    {
      code: `
        const response = await shell\`gh api repos/x/actions/runs\`.json<unknown>();
        if ('workflow_runs' in response) use(response);
      `,
      errors: [{ messageId: 'manualPropertyProbe' }],
    },

    // Number.isSafeInteger on a member.
    {
      code: `
        const data = JSON.parse(text);
        if (Number.isSafeInteger(data.id)) use(data);
      `,
      errors: [{ messageId: 'manualPropertyProbe' }],
    },

    // Destructured properties declared as unknown are untrusted.
    {
      code: `
        function read({ value }: { value: unknown }) {
          return typeof value === 'object' && value !== null ? Reflect.get(value, 'x') : undefined;
        }
      `,
      errors: [{ messageId: 'manualObjectCheck' }],
    },
    {
      code: `
        function read({ body }: { body: Record<string, unknown> }) {
          return typeof body.name === 'string' ? body.name : '';
        }
      `,
      errors: [
        {
          messageId: 'manualPropertyProbe',
          data: { name: 'body', hint: genericHint },
        },
      ],
    },
    {
      code: `
        type Request = { body: unknown };
        function read({ body }: Request) {
          return 'name' in body ? body.name : '';
        }
      `,
      errors: [{ messageId: 'manualPropertyProbe' }],
    },
    {
      code: `
        interface Event { payload: Record<string, unknown> }
        function read({ payload = {} }: Event) {
          return typeof payload.id === 'string' ? payload.id : '';
        }
      `,
      errors: [{ messageId: 'manualPropertyProbe' }],
    },
    {
      code: `
        function read({ attrs }: Record<string, unknown>) {
          return typeof attrs === 'string' ? attrs : '';
        }
      `,
      errors: [{ messageId: 'manualPropertyProbe' }],
    },

    // Each library has its own hint.
    {
      code: `
        import { Type } from 'typebox';
        function isRecord(value: unknown): value is object {
          return typeof value === 'object' && value !== null;
        }
      `,
      errors: [
        {
          message:
            'Replace this hand-written type guard with a schema check. A schema documents the shape and narrows the type. With TypeBox: `Value.Check(Schema, value)`.',
        },
      ],
    },
    {
      code: `
        import * as v from 'valibot';
        const data = JSON.parse(text);
        if ('id' in data) use(data);
      `,
      errors: [
        {
          message:
            '`data` is unvalidated input. Validate it once with a schema instead of probing its properties. With Valibot: `v.is(Schema, data)`.',
        },
      ],
    },
    {
      code: `
        import { z } from 'zod';
        if (typeof input === 'object' && input !== null) use(input);
      `,
      errors: [
        {
          message:
            "Describe the expected object with a schema instead of checking `typeof input === 'object'` by hand. With Zod: `Schema.safeParse(input)`.",
        },
      ],
    },
    {
      code: `
        import { z } from 'zod';
        if (typeof input === 'object' && input !== null) use(input);
      `,
      options: [{ schemaLibrary: 'typebox' }],
      errors: [
        {
          message:
            "Describe the expected object with a schema instead of checking `typeof input === 'object'` by hand. With TypeBox: `Value.Check(Schema, input)`.",
        },
      ],
    },
    {
      code: `
        const data = JSON.parse(text);
        if ('id' in data) use(data);
      `,
      options: [{ schemaLibrary: 'valibot' }],
      errors: [
        {
          message:
            '`data` is unvalidated input. Validate it once with a schema instead of probing its properties. With Valibot: `v.is(Schema, data)`.',
        },
      ],
    },
    {
      code: `
        function isNode(value: unknown): value is Node {
          return 'id' in (value as object);
        }
      `,
      options: [{ schemaLibrary: 'zod' }],
      errors: [
        {
          message:
            'Replace this hand-written type guard with a schema check. A schema documents the shape and narrows the type. With Zod: `Schema.safeParse(value)`.',
        },
      ],
    },
  ],
});

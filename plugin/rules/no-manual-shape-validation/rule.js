import {
  createRule,
  findVariable,
  getIdentifierName,
} from '../../utils/utils.js';

const typeboxSourcePattern = /^(?:@sinclair\/)?typebox(?:\/|$)/;
const valibotSourcePattern = /^valibot(?:\/|$)/;
const zodSourcePattern = /^zod(?:\/|$)/;

const typeboxMethods = new Set(['Check', 'Parse', 'Decode']);
const valibotFunctions = new Set(['is', 'parse', 'safeParse', 'assert']);
const zodMethods = new Set(['parse', 'safeParse', 'parseAsync']);

const equalityOperators = new Set(['==', '===', '!=', '!==']);

// Number checks that only make sense on a value of unknown type.
const numberChecks = new Set([
  'Number.isInteger',
  'Number.isFinite',
  'Number.isSafeInteger',
]);

const ownPropertyChecks = new Set([
  'Reflect.get',
  'Reflect.has',
  'Object.hasOwn',
  'Object.prototype.hasOwnProperty.call',
]);

// Callback parameter that receives the array element, by method.
const arrayCallbackElementIndex = new Map([
  ['every', 0],
  ['filter', 0],
  ['find', 0],
  ['findIndex', 0],
  ['findLast', 0],
  ['findLastIndex', 0],
  ['flatMap', 0],
  ['forEach', 0],
  ['map', 0],
  ['some', 0],
  ['reduce', 1],
  ['reduceRight', 1],
]);

const libraryHints = {
  typebox: name => `With TypeBox: \`Value.Check(Schema, ${name})\`.`,
  valibot: name => `With Valibot: \`v.is(Schema, ${name})\`.`,
  zod: name => `With Zod: \`Schema.safeParse(${name})\`.`,
  generic: () => 'Use a schema validator such as TypeBox, Valibot or Zod.',
};

export const rule = createRule({
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Disallow hand-written shape checks on unknown data, and validate it with a schema instead.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          // 'auto' picks the library from the file's imports.
          schemaLibrary: {
            enum: ['auto', 'typebox', 'valibot', 'zod'],
          },
          // Extra callees accepted as schema validation, e.g. 'validator.Check'.
          schemaCalls: { type: 'array', items: { type: 'string' } },
          // Extra callees whose result is untrusted, e.g. 'readJsonFile'.
          untrustedSources: { type: 'array', items: { type: 'string' } },
          allowCatchParameters: { type: 'boolean' },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      manualTypeGuard:
        'Replace this hand-written type guard with a schema check. A schema documents the shape and narrows the type. {{hint}}',
      manualObjectCheck:
        "Describe the expected object with a schema instead of checking `typeof {{name}} === 'object'` by hand. {{hint}}",
      manualPropertyProbe:
        '`{{name}}` is unvalidated input. Validate it once with a schema instead of probing its properties. {{hint}}',
    },
  },

  create(context) {
    if (/\.d\.[cm]?ts$/.test(context.filename)) {
      return {};
    }

    const options = context.options[0] ?? {};
    const schemaLibraryOption = options.schemaLibrary ?? 'auto';
    const schemaCalls = new Set(options.schemaCalls);
    const untrustedSources = new Set(options.untrustedSources);
    const allowCatchParameters = options.allowCatchParameters ?? true;

    const { sourceCode } = context;
    const variableInfos = new Map();
    const manualGuards = new Set();
    const probedRoots = new Map();
    let library = 'generic';
    let importsZod = false;

    function resolve(identifier) {
      const scope = sourceCode.getScope(identifier);

      const reference = scope.references.find(
        candidate => candidate.identifier === identifier
      );

      return (
        reference?.resolved ?? findVariable({ name: identifier.name, scope })
      );
    }

    function getImport(variable) {
      const definition = variable?.defs.find(
        candidate => candidate.type === 'ImportBinding'
      );

      const specifier = definition?.node;
      const source = specifier?.parent?.source?.value;

      if (typeof source !== 'string') {
        return;
      }

      return {
        source,
        namespace: specifier.type === 'ImportNamespaceSpecifier',
        imported:
          specifier.type === 'ImportSpecifier'
            ? (specifier.imported.name ?? specifier.imported.value)
            : undefined,
      };
    }

    function isImportedFrom({ identifier, pattern, importedName }) {
      if (identifier?.type !== 'Identifier') {
        return false;
      }

      const imported = getImport(resolve(identifier));

      return (
        imported !== undefined &&
        pattern.test(imported.source) &&
        (importedName === undefined
          ? imported.namespace
          : imported.imported === importedName)
      );
    }

    function isCompiledTypeboxValidator(identifier) {
      const variable = resolve(identifier);

      return (
        variable?.defs.some(definition => {
          const init =
            definition.type === 'Variable' ? definition.node.init : undefined;

          if (init?.type !== 'CallExpression') {
            return false;
          }

          const { callee } = init;

          if (callee.type === 'Identifier') {
            return isImportedFrom({
              identifier: callee,
              pattern: typeboxSourcePattern,
              importedName: 'Compile',
            });
          }

          return (
            callee.type === 'MemberExpression' &&
            !callee.computed &&
            callee.property.name === 'Compile' &&
            isImportedFrom({
              identifier: callee.object,
              pattern: typeboxSourcePattern,
              importedName: 'TypeCompiler',
            })
          );
        }) ?? false
      );
    }

    function isSchemaCall(node) {
      if (node?.type !== 'CallExpression') {
        return false;
      }

      const { callee } = node;
      const calleeName = getIdentifierName(callee);

      if (calleeName && schemaCalls.has(calleeName)) {
        return true;
      }

      if (callee.type === 'Identifier') {
        const imported = getImport(resolve(callee));

        return (
          imported !== undefined &&
          valibotSourcePattern.test(imported.source) &&
          valibotFunctions.has(imported.imported)
        );
      }

      if (callee.type !== 'MemberExpression' || callee.computed) {
        return false;
      }

      const method = callee.property.name;

      if (typeboxMethods.has(method)) {
        if (schemaLibraryOption === 'typebox') {
          return true;
        }

        if (
          callee.object.type === 'Identifier' &&
          (isImportedFrom({
            identifier: callee.object,
            pattern: typeboxSourcePattern,
            importedName: 'Value',
          }) ||
            isCompiledTypeboxValidator(callee.object))
        ) {
          return true;
        }
      }

      if (
        valibotFunctions.has(method) &&
        isImportedFrom({
          identifier: callee.object,
          pattern: valibotSourcePattern,
        })
      ) {
        return true;
      }

      return (
        zodMethods.has(method) && (importsZod || schemaLibraryOption === 'zod')
      );
    }

    function isAcceptedSchemaCheck(node) {
      if (
        node?.type === 'MemberExpression' &&
        !node.computed &&
        node.property.name === 'success'
      ) {
        const call = node.object;

        // `.safeParse(...).success` is a schema check in Zod and Valibot alike.
        return (
          isSchemaCall(call) ||
          (call.type === 'CallExpression' &&
            call.callee.type === 'MemberExpression' &&
            call.callee.property.name === 'safeParse')
        );
      }

      return isSchemaCall(node);
    }

    function isUntrustedSourceCall(node) {
      if (node?.type !== 'CallExpression') {
        return false;
      }

      const name = getIdentifierName(node.callee);

      return name === 'JSON.parse' || untrustedSources.has(name);
    }

    function isJsonBodyCall(node) {
      const typeArgument = node?.typeArguments?.params[0];

      // `.json<User>()` declares the body type, while `.json<unknown>()` does not.
      return (
        node?.type === 'CallExpression' &&
        node.arguments.length === 0 &&
        node.callee.type === 'MemberExpression' &&
        !node.callee.computed &&
        node.callee.property.name === 'json' &&
        (typeArgument === undefined || isUnknownType(typeArgument))
      );
    }

    function sourceRoot(node) {
      return {
        root: { key: node, name: sourceCode.getText(node) },
        derived: false,
        fromProperty: false,
      };
    }

    function derive({ info, fromProperty }) {
      return info && { root: info.root, derived: true, fromProperty };
    }

    /**
     * Describes where an untrusted expression comes from: the root value it was
     * read from, whether it was derived from that root (a member, an element or
     * a destructured part) or is the root itself, and whether it was read from
     * a property rather than an array element.
     */
    function getUntrustedInfo(node) {
      switch (node?.type) {
        case 'Identifier': {
          const variable = resolve(node);
          const info = variable ? getVariableInfo(variable) : undefined;

          return info && !isNarrowedToTyped({ node, variable })
            ? info
            : undefined;
        }

        case 'MemberExpression':
          return derive({
            info: getUntrustedInfo(node.object),
            fromProperty: true,
          });

        case 'ChainExpression':
        case 'ParenthesizedExpression':
        case 'TSNonNullExpression':
        case 'TSSatisfiesExpression':
          return getUntrustedInfo(node.expression);

        case 'AwaitExpression':
          return isJsonBodyCall(node.argument)
            ? sourceRoot(node)
            : getUntrustedInfo(node.argument);

        case 'CallExpression': {
          if (isUntrustedSourceCall(node)) {
            return sourceRoot(node);
          }

          const name = getIdentifierName(node.callee);

          if (name === 'Object.values' || name === 'Object.entries') {
            return derive({
              info: getUntrustedInfo(node.arguments[0]),
              fromProperty: false,
            });
          }

          return;
        }

        case 'ConditionalExpression':
          return (
            getUntrustedInfo(node.consequent) ??
            getUntrustedInfo(node.alternate)
          );

        case 'LogicalExpression':
          return getUntrustedInfo(node.left) ?? getUntrustedInfo(node.right);

        case 'TSAsExpression':
        case 'TSTypeAssertion':
          return isUnknownType(node.typeAnnotation)
            ? sourceRoot(node)
            : undefined;
      }
    }

    function getVariableInfo(variable) {
      if (variableInfos.has(variable)) {
        return variableInfos.get(variable);
      }

      // Guards against cycles such as `let a = b; let b = a;`.
      variableInfos.set(variable, undefined);

      let info;

      for (const definition of variable.defs) {
        info = getDefinitionInfo({ variable, definition });

        if (info) {
          break;
        }
      }

      variableInfos.set(variable, info);
      return info;
    }

    function getDefinitionInfo({ variable, definition }) {
      const ownInfo = {
        root: { key: variable, name: variable.name },
        derived: false,
        fromProperty: false,
      };

      if (definition.type === 'CatchClause') {
        return allowCatchParameters ? undefined : ownInfo;
      }

      const binding = getBinding(definition.name);

      if (binding.annotation) {
        if (!binding.derived) {
          return isUnknownType(binding.annotation) ? ownInfo : undefined;
        }

        // `{ attrs }: Record<string, unknown>` reads a part of an untrusted value.
        if (isUnknownType(binding.annotation)) {
          return {
            root: ownInfo.root,
            derived: true,
            fromProperty: binding.fromProperty,
          };
        }

        // `{ value }: { value: unknown }` declares the part itself as unknown.
        const key = getDestructuredKey({
          identifier: definition.name,
          pattern: binding.top,
        });

        const memberType =
          key === undefined
            ? undefined
            : getMemberType({ type: binding.annotation, key });

        return isUnknownType(memberType) ? ownInfo : undefined;
      }

      if (definition.type === 'Parameter') {
        return derive({
          info: getCallbackElementInfo({
            fn: definition.node,
            parameter: binding.top,
          }),
          fromProperty: binding.fromProperty,
        });
      }

      if (
        definition.type !== 'Variable' ||
        definition.node.type !== 'VariableDeclarator'
      ) {
        return;
      }

      const declarator = definition.node;

      if (declarator.init) {
        const info = getUntrustedInfo(declarator.init);

        if (!info) {
          return;
        }

        if (binding.derived) {
          return derive({ info, fromProperty: binding.fromProperty });
        }

        // `const copy = value` keeps the original root. A fresh untrusted
        // value, such as `JSON.parse(text)`, is rooted at the new variable.
        return info.derived || declarator.init.type === 'Identifier'
          ? info
          : ownInfo;
      }

      const loop = declarator.parent?.parent;

      if (loop?.type === 'ForOfStatement' && loop.left === declarator.parent) {
        return derive({
          info: getUntrustedInfo(loop.right),
          fromProperty: binding.fromProperty,
        });
      }
    }

    /**
     * Whether a condition, when true, gives `variable` a declared type: an
     * `instanceof` check, a schema check or a call to a type guard with a
     * specific predicate. `asserting` looks for statements that throw instead.
     */
    function isTypingCondition({ condition, variable, asserting }) {
      function refersToVariable(node) {
        return node?.type === 'Identifier' && resolve(node) === variable;
      }

      if (
        !asserting &&
        condition.type === 'BinaryExpression' &&
        condition.operator === 'instanceof'
      ) {
        return refersToVariable(condition.left);
      }

      if (isAcceptedSchemaCheck(condition)) {
        const call =
          condition.type === 'MemberExpression' ? condition.object : condition;

        return call.arguments.some(refersToVariable);
      }

      if (
        condition.type !== 'CallExpression' ||
        condition.callee.type !== 'Identifier' ||
        !condition.arguments.some(refersToVariable)
      ) {
        return false;
      }

      const guard = getLocalTypeGuard(resolve(condition.callee));

      return (
        guard !== undefined &&
        guard.predicate.asserts === asserting &&
        ((guard.fn.body && isSchemaGuardBody(guard.fn)) ||
          !isLooseType(guard.predicate.typeAnnotation?.typeAnnotation))
      );
    }

    function isNarrowedToTyped({ node, variable }) {
      function narrows(condition) {
        return isTypingCondition({ condition, variable, asserting: false });
      }

      let current = node;

      for (let parent = node.parent; parent; parent = parent.parent) {
        switch (parent.type) {
          case 'LogicalExpression': {
            if (
              parent.right === current &&
              ((parent.operator === '&&' &&
                getConjuncts(parent.left).some(narrows)) ||
                (parent.operator === '||' &&
                  getNegatedDisjuncts(parent.left).some(narrows)))
            ) {
              return true;
            }

            break;
          }

          case 'ConditionalExpression':
          case 'IfStatement': {
            if (
              (parent.consequent === current &&
                getConjuncts(parent.test).some(narrows)) ||
              (parent.alternate === current &&
                getNegatedDisjuncts(parent.test).some(narrows))
            ) {
              return true;
            }

            break;
          }

          case 'BlockStatement':
          case 'Program': {
            const earlier = parent.body.slice(0, parent.body.indexOf(current));

            if (
              earlier.some(statement =>
                isNarrowingStatement({ statement, variable, narrows })
              )
            ) {
              return true;
            }

            break;
          }
        }

        current = parent;
      }

      return false;
    }

    // `if (!check(value)) return;` and `assertValue(value);` narrow the code
    // after them.
    function isNarrowingStatement({ statement, variable, narrows }) {
      if (statement.type === 'IfStatement') {
        return (
          !statement.alternate &&
          alwaysExits(statement.consequent) &&
          getNegatedDisjuncts(statement.test).some(narrows)
        );
      }

      return (
        statement.type === 'ExpressionStatement' &&
        isTypingCondition({
          condition: statement.expression,
          variable,
          asserting: true,
        })
      );
    }

    function getLocalTypeGuard(variable) {
      for (const definition of variable?.defs ?? []) {
        const fn =
          definition.type === 'FunctionName'
            ? definition.node
            : definition.type === 'Variable'
              ? definition.node.init
              : undefined;

        const predicate = fn?.returnType?.typeAnnotation;

        if (predicate?.type === 'TSTypePredicate') {
          return { fn, predicate };
        }
      }
    }

    // Untyped values are checked for objects as well, since the rule cannot
    // see what TypeScript infers for them.
    function isUntypedValue(node) {
      let root = node;

      while (
        root.type === 'MemberExpression' ||
        root.type === 'ChainExpression' ||
        root.type === 'TSNonNullExpression'
      ) {
        root = root.type === 'MemberExpression' ? root.object : root.expression;
      }

      if (root.type !== 'Identifier') {
        return false;
      }

      const variable = resolve(root);

      if (!variable) {
        return true;
      }

      return variable.defs.some(definition => {
        if (definition.type !== 'Parameter' && definition.type !== 'Variable') {
          return false;
        }

        if (getBinding(definition.name).annotation) {
          return false;
        }

        if (definition.type === 'Variable') {
          return !definition.node.init;
        }

        // Inline callbacks get their parameter types from the context.
        const fn = definition.node;

        return (
          fn.type === 'FunctionDeclaration' ||
          (fn.parent?.type === 'VariableDeclarator' &&
            !fn.parent.id.typeAnnotation)
        );
      });
    }

    // The declared type of property `key` in a type literal, or in a local
    // type alias or interface.
    function getMemberType({ type, key, visited = new Set() }) {
      if (type.type === 'TSParenthesizedType') {
        return getMemberType({ type: type.typeAnnotation, key, visited });
      }

      if (type.type === 'TSTypeLiteral') {
        return findPropertyType({ members: type.members, key });
      }

      if (
        type.type !== 'TSTypeReference' ||
        type.typeName.type !== 'Identifier' ||
        type.typeArguments?.params.length
      ) {
        return;
      }

      const variable = findVariable({
        name: type.typeName.name,
        scope: sourceCode.getScope(type),
      });

      if (!variable || visited.has(variable)) {
        return;
      }

      visited.add(variable);

      for (const definition of variable.defs) {
        const declaration = definition.node;

        if (declaration.type === 'TSTypeAliasDeclaration') {
          return getMemberType({
            type: declaration.typeAnnotation,
            key,
            visited,
          });
        }

        if (declaration.type === 'TSInterfaceDeclaration') {
          return findPropertyType({ members: declaration.body.body, key });
        }
      }
    }

    function getCallbackElementInfo({ fn, parameter }) {
      const call = fn.parent;

      if (call?.type !== 'CallExpression') {
        return;
      }

      const { callee } = call;

      if (
        call.arguments[0] !== fn ||
        callee.type !== 'MemberExpression' ||
        callee.computed ||
        fn.params.indexOf(parameter) !==
          arrayCallbackElementIndex.get(callee.property.name)
      ) {
        return;
      }

      return getUntrustedInfo(callee.object);
    }

    function getEnclosingFunction(node) {
      for (let current = node.parent; current; current = current.parent) {
        if (
          current.type === 'FunctionDeclaration' ||
          current.type === 'FunctionExpression' ||
          current.type === 'ArrowFunctionExpression'
        ) {
          return current;
        }
      }
    }

    function isInsideManualGuard(node) {
      for (let current = node.parent; current; current = current.parent) {
        if (manualGuards.has(current)) {
          return true;
        }
      }

      return false;
    }

    function getHint(name) {
      return libraryHints[library](name);
    }

    // Returns false when the root was already reported in this function.
    function markProbed({ node, root }) {
      const scope = getEnclosingFunction(node) ?? sourceCode.ast;
      let roots = probedRoots.get(scope);

      if (!roots) {
        roots = new Set();
        probedRoots.set(scope, roots);
      }

      if (roots.has(root.key)) {
        return false;
      }

      roots.add(root.key);
      return true;
    }

    function reportProbe({ node, info }) {
      if (isInsideManualGuard(node) || !markProbed({ node, root: info.root })) {
        return;
      }

      context.report({
        node,
        messageId: 'manualPropertyProbe',
        data: { name: info.root.name, hint: getHint(info.root.name) },
      });
    }

    function checkTypeGuard(fn) {
      const predicate = fn.returnType?.typeAnnotation;

      if (predicate?.type !== 'TSTypePredicate' || !fn.body) {
        return;
      }

      const unknownParameter = fn.params
        .map(parameter =>
          parameter.type === 'AssignmentPattern' ? parameter.left : parameter
        )
        .find(
          parameter =>
            parameter.typeAnnotation &&
            isUnknownType(parameter.typeAnnotation.typeAnnotation)
        );

      if (
        !unknownParameter ||
        isSchemaGuardBody(fn) ||
        (unknownParameter.type === 'Identifier' &&
          isPrimitiveGuardBody({ fn, name: unknownParameter.name }))
      ) {
        return;
      }

      manualGuards.add(fn);

      const name =
        unknownParameter.type === 'Identifier'
          ? unknownParameter.name
          : 'value';

      context.report({
        node: getFunctionNameNode(fn),
        messageId: 'manualTypeGuard',
        data: { hint: getHint(name) },
      });
    }

    function isSchemaGuardBody(fn) {
      if (fn.body.type !== 'BlockStatement') {
        return isAcceptedSchemaCheck(fn.body);
      }

      if (fn.body.body.length !== 1) {
        return false;
      }

      const [statement] = fn.body.body;

      // `asserts value is T` guards call a throwing schema function.
      if (statement.type === 'ExpressionStatement') {
        return isAcceptedSchemaCheck(statement.expression);
      }

      return (
        statement.type === 'ReturnStatement' &&
        isAcceptedSchemaCheck(statement.argument)
      );
    }

    function checkObjectCheck(node) {
      const operand = getTypeofOperand({ node, expected: 'object' });

      if (
        !operand ||
        isInsideManualGuard(node) ||
        isAllowedCatchValue(operand)
      ) {
        return false;
      }

      // Checking a value with a declared type is ordinary union narrowing.
      const info = getUntrustedInfo(operand);

      if (!info && !isUntypedValue(operand)) {
        return false;
      }

      const text = normalizedText(operand);
      const conditions = [];
      collectChainConditions(getChainTop(node), conditions);

      const hasNullOrArrayCheck = conditions.some(
        condition =>
          condition !== node &&
          (isNullComparison({ node: condition, text }) ||
            isArrayIsArrayCall({ node: condition, text }))
      );

      if (!hasNullOrArrayCheck) {
        return false;
      }

      const name = sourceCode.getText(operand);

      context.report({
        node,
        messageId: 'manualObjectCheck',
        data: { name, hint: getHint(name) },
      });

      // Probes of the same value in this function would repeat the report.
      if (info) {
        markProbed({ node, root: info.root });
      }

      return true;
    }

    function isAllowedCatchValue(node) {
      if (!allowCatchParameters) {
        return false;
      }

      let root = node;

      while (
        root.type === 'MemberExpression' ||
        root.type === 'ChainExpression'
      ) {
        root = root.type === 'ChainExpression' ? root.expression : root.object;
      }

      return (
        root.type === 'Identifier' &&
        (resolve(root)?.defs.some(
          definition => definition.type === 'CatchClause'
        ) ??
          false)
      );
    }

    function normalizedText(node) {
      return sourceCode.getText(node).replaceAll(/\s+/g, '');
    }

    function isNullComparison({ node, text }) {
      if (
        node.type !== 'BinaryExpression' ||
        !equalityOperators.has(node.operator)
      ) {
        return false;
      }

      return (
        (isNullLiteral(node.right) && normalizedText(node.left) === text) ||
        (isNullLiteral(node.left) && normalizedText(node.right) === text)
      );
    }

    function isArrayIsArrayCall({ node, text }) {
      return (
        node.type === 'CallExpression' &&
        getIdentifierName(node.callee) === 'Array.isArray' &&
        node.arguments[0] !== undefined &&
        normalizedText(node.arguments[0]) === text
      );
    }

    function checkTypeofProbe(node) {
      const operand = getTypeofOperand({ node });

      if (!operand) {
        return;
      }

      // `typeof element === 'string'` on array elements filters primitives,
      // which is not a shape check.
      const info = getUntrustedInfo(operand);

      if (info?.fromProperty) {
        reportProbe({ node, info });
      }
    }

    function checkInProbe(node) {
      if (node.operator !== 'in' || node.left.type === 'PrivateIdentifier') {
        return;
      }

      const info = getUntrustedInfo(node.right);

      if (info) {
        reportProbe({ node, info });
      }
    }

    function checkCallProbe(node) {
      const name = getIdentifierName(node.callee);
      const [firstArgument] = node.arguments;

      if (
        ownPropertyChecks.has(name) ||
        name?.endsWith('.hasOwnProperty.call')
      ) {
        const info = getUntrustedInfo(firstArgument);

        if (info) {
          reportProbe({ node, info });
        }

        return;
      }

      if (numberChecks.has(name) || name === 'Array.isArray') {
        const info = getUntrustedInfo(firstArgument);

        if (info?.fromProperty) {
          reportProbe({ node, info });
        }

        return;
      }

      if (
        node.callee.type === 'MemberExpression' &&
        !node.callee.computed &&
        node.callee.property.name === 'hasOwnProperty'
      ) {
        const info = getUntrustedInfo(node.callee.object);

        if (info) {
          reportProbe({ node, info });
        }
      }
    }

    return {
      Program(program) {
        const sources = program.body
          .filter(statement => statement.type === 'ImportDeclaration')
          .map(statement => statement.source.value);

        importsZod = sources.some(source => zodSourcePattern.test(source));

        if (schemaLibraryOption !== 'auto') {
          library = schemaLibraryOption;
        } else if (sources.some(source => typeboxSourcePattern.test(source))) {
          library = 'typebox';
        } else if (sources.some(source => valibotSourcePattern.test(source))) {
          library = 'valibot';
        } else if (importsZod) {
          library = 'zod';
        }
      },

      FunctionDeclaration: checkTypeGuard,
      FunctionExpression: checkTypeGuard,
      ArrowFunctionExpression: checkTypeGuard,

      BinaryExpression(node) {
        if (equalityOperators.has(node.operator)) {
          if (!checkObjectCheck(node)) {
            checkTypeofProbe(node);
          }

          return;
        }

        checkInProbe(node);
      },

      CallExpression: checkCallProbe,
    };
  },
});

/**
 * Finds the type annotation that applies to a binding, walking out of
 * destructuring patterns. `derived` is true when the binding is a part of
 * the annotated value rather than the value itself, and `fromProperty` when
 * that part is an object property.
 */
function getBinding(identifier) {
  let node = identifier;
  let derived = false;
  let fromProperty = false;

  while (!node.typeAnnotation) {
    const parent = node.parent;

    if (parent?.type === 'Property' && parent.value === node) {
      derived = true;
      fromProperty = true;
      node = parent.parent;
    } else if (parent?.type === 'ArrayPattern') {
      derived = true;
      node = parent;
    } else if (
      parent?.type === 'RestElement' ||
      (parent?.type === 'AssignmentPattern' && parent.left === node)
    ) {
      node = parent;
    } else {
      return { annotation: undefined, top: node, derived, fromProperty };
    }
  }

  return {
    annotation: node.typeAnnotation.typeAnnotation,
    top: node,
    derived,
    fromProperty,
  };
}

// Predicates such as `value is object` that say nothing about the shape.
function isLooseType(node) {
  if (!node || isUnknownType(node) || node.type === 'TSObjectKeyword') {
    return true;
  }

  if (node.type === 'TSTypeLiteral') {
    return node.members.length === 0;
  }

  if (node.type !== 'TSTypeReference' || node.typeName.type !== 'Identifier') {
    return false;
  }

  return (
    node.typeName.name === 'Object' ||
    (node.typeName.name === 'Record' &&
      node.typeArguments?.params[1]?.type === 'TSAnyKeyword')
  );
}

/**
 * Whether a guard's body only checks `instanceof`, the parameter's primitive
 * type, or calls functions on the parameter, such as
 * `Number.isSafeInteger(value)` or `Number.isNaN(value.getTime())`.
 */
function isPrimitiveGuardBody({ fn, name }) {
  const [statement] = fn.body.type === 'BlockStatement' ? fn.body.body : [];

  const expression =
    fn.body.type !== 'BlockStatement'
      ? fn.body
      : fn.body.body.length === 1 && statement.type === 'ReturnStatement'
        ? statement.argument
        : undefined;

  if (!expression) {
    return false;
  }

  function isParameter(node) {
    return node?.type === 'Identifier' && node.name === name;
  }

  function isParameterValue(node) {
    return (
      isParameter(node) ||
      (node?.type === 'CallExpression' &&
        node.callee.type === 'MemberExpression' &&
        isParameterValue(node.callee.object))
    );
  }

  const conditions = [];
  collectChainConditions(expression, conditions);

  return conditions.every(condition => {
    if (condition.type === 'BinaryExpression') {
      if (condition.operator === 'instanceof') {
        return isParameter(condition.left);
      }

      const comparison = getTypeofComparison(condition);

      return (
        comparison !== undefined &&
        comparison.type !== 'object' &&
        isParameter(comparison.operand)
      );
    }

    if (condition.type !== 'CallExpression') {
      return false;
    }

    const calleeName = getIdentifierName(condition.callee);

    if (
      calleeName === 'Array.isArray' ||
      ownPropertyChecks.has(calleeName) ||
      calleeName?.endsWith('hasOwnProperty') ||
      calleeName?.endsWith('hasOwnProperty.call')
    ) {
      return false;
    }

    return (
      condition.arguments.some(isParameterValue) ||
      (condition.callee.type === 'MemberExpression' &&
        isParameterValue(condition.callee.object))
    );
  });
}

// Conditions that are all true when `node` is true.
function getConjuncts(node) {
  return node.type === 'LogicalExpression' && node.operator === '&&'
    ? [...getConjuncts(node.left), ...getConjuncts(node.right)]
    : [node];
}

// Conditions that are all true when `node` is false, from `!a || !b`.
function getNegatedDisjuncts(node) {
  if (node.type === 'LogicalExpression' && node.operator === '||') {
    return [
      ...getNegatedDisjuncts(node.left),
      ...getNegatedDisjuncts(node.right),
    ];
  }

  return node.type === 'UnaryExpression' && node.operator === '!'
    ? [node.argument]
    : [];
}

function alwaysExits(statement) {
  switch (statement.type) {
    case 'ReturnStatement':
    case 'ThrowStatement':
    case 'ContinueStatement':
    case 'BreakStatement':
      return true;

    case 'BlockStatement':
      return statement.body.length > 0 && alwaysExits(statement.body.at(-1));

    default:
      return false;
  }
}

function getDestructuredKey({ identifier, pattern }) {
  let node = identifier;

  if (node.parent?.type === 'AssignmentPattern' && node.parent.left === node) {
    node = node.parent;
  }

  const property = node.parent;

  if (
    property?.type !== 'Property' ||
    property.value !== node ||
    property.parent !== pattern ||
    property.computed
  ) {
    return;
  }

  return getPropertyKeyName(property.key);
}

function getPropertyKeyName(key) {
  if (key.type === 'Identifier') {
    return key.name;
  }

  return key.type === 'Literal' ? String(key.value) : undefined;
}

function findPropertyType({ members, key }) {
  const member = members.find(
    candidate =>
      candidate.type === 'TSPropertySignature' &&
      !candidate.computed &&
      getPropertyKeyName(candidate.key) === key
  );

  return member?.typeAnnotation?.typeAnnotation;
}

function isUnknownType(node) {
  switch (node?.type) {
    case 'TSUnknownKeyword':
      return true;

    case 'TSParenthesizedType':
      return isUnknownType(node.typeAnnotation);

    case 'TSArrayType':
      return node.elementType.type === 'TSUnknownKeyword';

    case 'TSTypeOperator':
      return node.operator === 'readonly' && isUnknownType(node.typeAnnotation);

    case 'TSTypeLiteral':
      return (
        node.members.length === 1 &&
        node.members[0].type === 'TSIndexSignature' &&
        node.members[0].typeAnnotation?.typeAnnotation.type ===
          'TSUnknownKeyword'
      );

    case 'TSTypeReference': {
      const name = node.typeName.type === 'Identifier' && node.typeName.name;
      const parameters = node.typeArguments?.params ?? [];

      if (name === 'Record') {
        return parameters[1]?.type === 'TSUnknownKeyword';
      }

      return (
        (name === 'Array' || name === 'ReadonlyArray') &&
        parameters[0]?.type === 'TSUnknownKeyword'
      );
    }

    default:
      return false;
  }
}

function getTypeofComparison(node) {
  if (!equalityOperators.has(node.operator)) {
    return;
  }

  for (const [typeofSide, literalSide] of [
    [node.left, node.right],
    [node.right, node.left],
  ]) {
    if (
      typeofSide.type === 'UnaryExpression' &&
      typeofSide.operator === 'typeof' &&
      literalSide.type === 'Literal' &&
      typeof literalSide.value === 'string'
    ) {
      return { operand: typeofSide.argument, type: literalSide.value };
    }
  }
}

function getTypeofOperand({ node, expected }) {
  const comparison = getTypeofComparison(node);

  return comparison && (expected === undefined || comparison.type === expected)
    ? comparison.operand
    : undefined;
}

function isNullLiteral(node) {
  return node.type === 'Literal' && node.raw === 'null';
}

function getChainTop(node) {
  let current = node;

  while (
    current.parent?.type === 'LogicalExpression' &&
    current.parent.operator !== '??'
  ) {
    current = current.parent;
  }

  return current;
}

function collectChainConditions(node, conditions) {
  if (node.type === 'LogicalExpression' && node.operator !== '??') {
    collectChainConditions(node.left, conditions);
    collectChainConditions(node.right, conditions);
  } else if (node.type === 'UnaryExpression' && node.operator === '!') {
    collectChainConditions(node.argument, conditions);
  } else {
    conditions.push(node);
  }
}

function getFunctionNameNode(fn) {
  if (fn.id) {
    return fn.id;
  }

  const parent = fn.parent;

  if (parent?.type === 'VariableDeclarator') {
    return parent.id;
  }

  if (
    parent?.type === 'MethodDefinition' ||
    parent?.type === 'Property' ||
    parent?.type === 'PropertyDefinition'
  ) {
    return parent.key;
  }

  return fn;
}

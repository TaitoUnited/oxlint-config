import { createRule } from '../../utils/utils.js';

export const rule = createRule({
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Disallow `for` loops without a condition, such as `for (;;)`.',
    },
    schema: [],
    messages: {
      missingCondition:
        'Give the `for` loop a condition. `for (;;)` hides that the loop only ends through `break`, `return` or `throw`. Write the exit condition in the loop header, or use `while (true)` to make the endless loop explicit.',
    },
  },

  create(context) {
    return {
      ForStatement(node) {
        if (node.test === null) {
          context.report({ node, messageId: 'missingCondition' });
        }
      },
    };
  },
});

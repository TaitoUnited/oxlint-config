import { createPlugin } from '../plugin/utils/utils.js';
import { rule as graphqlMutationReturnsEntity } from './rules/graphql-mutation-returns-entity/rule.js';
import { rule as noInternalTestMocks } from './rules/no-internal-test-mocks/rule.js';
import { rule as pandaNoPointerCursor } from './rules/panda-no-pointer-cursor/rule.js';
import { rule as reactNoRedundantStack } from './rules/react-no-redundant-stack/rule.js';

/**
 * Draft rules that are not published. Load them from a local clone of this
 * repository to try them in a project. See `drafts/README.md`.
 */
export const rules = {
  'graphql-mutation-returns-entity': graphqlMutationReturnsEntity,
  'no-internal-test-mocks': noInternalTestMocks,
  'panda-no-pointer-cursor': pandaNoPointerCursor,
  'react-no-redundant-stack': reactNoRedundantStack,
};

export default createPlugin({
  name: 'taito-drafts',
  version: '0.0.0',
  rules,
});

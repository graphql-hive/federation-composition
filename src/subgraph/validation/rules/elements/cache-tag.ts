import { ASTVisitor, GraphQLError } from "graphql";
import type { SubgraphValidationContext } from "../../validation-context.js";

/**
 * `@cacheTag` (Federation v2.12) is part of the spec a subgraph can import,
 * but this library cannot compose it yet (Apollo composes it into `@join__directive`),
 * so any use of it fails the composition instead of being dropped from the supergraph.
 */
export function CacheTagRules(context: SubgraphValidationContext): ASTVisitor {
  return {
    Directive(node) {
      if (!context.isAvailableFederationDirective("cacheTag", node)) {
        return;
      }

      context.reportError(
        new GraphQLError(`@cacheTag is not yet supported.`, {
          extensions: { code: "UNSUPPORTED_FEATURE" },
        }),
      );
    },
  };
}

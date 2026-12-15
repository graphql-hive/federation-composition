import { GraphQLError } from "graphql";
import { satisfiesVersionRange } from "../../../utils/version.js";
import { SupergraphVisitorMap } from "../../composition/visitor.js";
import { SupergraphValidationContext } from "../validation-context.js";

export function InterfaceKeyMissingImplementationTypeRule(
  context: SupergraphValidationContext,
): SupergraphVisitorMap {
  return {
    InterfaceType(interfaceState) {
      if (!interfaceState.isEntity) {
        // We don't need to check for this rule for non-entities
        return;
      }

      for (const [graph, interfaceStateInGraph] of interfaceState.byGraph) {
        if (
          satisfiesVersionRange(interfaceStateInGraph.version, "< v2.3") ||
          // @interfaceObject types stand for all implementations, so they never miss any
          interfaceStateInGraph.isInterfaceObject
        ) {
          continue;
        }

        // A subgraph with a resolvable key on the interface has to be able to resolve every implementation type through it.
        const resolvableKey = interfaceStateInGraph.keys.find(
          (key) => key.resolvable,
        );

        if (!resolvableKey) {
          continue;
        }

        const typesToDefine = Array.from(interfaceState.implementedBy)
          .filter(
            (objectTypeName) =>
              !interfaceStateInGraph.implementedBy.has(objectTypeName),
          )
          .sort();

        if (typesToDefine.length === 0) {
          continue;
        }

        const graphName = context.graphIdToName(graph);

        context.reportError(
          new GraphQLError(
            `[${graphName}] Interface type "${
              interfaceState.name
            }" has a resolvable key (@key(fields: "${resolvableKey.fields}")) in subgraph "${graphName}" but that subgraph is missing some of the supergraph implementation types of "${
              interfaceState.name
            }". Subgraph "${graphName}" should define ${
              typesToDefine.length > 1 ? "types" : "type"
            } ${joinWithAnd(typesToDefine)} (and have ${
              typesToDefine.length > 1 ? "them" : "it"
            } implement "${interfaceState.name}").`,
            {
              extensions: {
                code: "INTERFACE_KEY_MISSING_IMPLEMENTATION_TYPE",
              },
            },
          ),
        );
      }
    },
  };
}

function joinWithAnd(list: string[]) {
  if (list.length <= 2) {
    return `"${list.join('" and "')}"`;
  }

  const last = list.pop();

  return `"${list.join('", "')}" and "${last}"`;
}

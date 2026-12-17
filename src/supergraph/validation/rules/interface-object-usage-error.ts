import { GraphQLError } from "graphql";
import { andList } from "../../../utils/format.js";
import { SupergraphVisitorMap } from "../../composition/visitor.js";
import { SupergraphValidationContext } from "../validation-context.js";

export function InterfaceObjectUsageErrorRule(
  context: SupergraphValidationContext,
): SupergraphVisitorMap {
  return {
    InterfaceType(interfaceState) {
      if (!interfaceState.hasInterfaceObject) {
        return;
      }

      for (const [_, interfaceStateInGraph] of interfaceState.byGraph) {
        if (!interfaceStateInGraph.isInterfaceObject) {
          return;
        }
      }

      const subgraphNames = Array.from(interfaceState.byGraph.keys())
        .map((graphId) => context.graphIdToName(graphId))
        .sort();

      context.reportError(
        new GraphQLError(
          `Type "${interfaceState.name}" is declared with @interfaceObject in all the subgraphs in which it is defined (it is defined in ${
            subgraphNames.length === 1 ? "subgraph" : "subgraphs"
          } ${andList(subgraphNames, false, '"')} but should be defined as an interface in at least one subgraph)`,
          {
            extensions: {
              code: "INTERFACE_OBJECT_USAGE_ERROR",
            },
          },
        ),
      );
    },
  };
}

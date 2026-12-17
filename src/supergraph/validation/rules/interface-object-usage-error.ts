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

      const interfaceObjectSubgraphs: string[] = [];
      const fed1SubgraphsWithInterfaceKey: string[] = [];
      let definedAsInterfaceSomewhere = false;

      for (const [graphId, interfaceStateInGraph] of interfaceState.byGraph) {
        const graphName = context.graphIdToName(graphId);

        if (interfaceStateInGraph.isInterfaceObject) {
          interfaceObjectSubgraphs.push(graphName);
          continue;
        }

        definedAsInterfaceSomewhere = true;

        // A Federation 1 subgraph with @key on the interface cannot be relied on
        // to resolve __typename of the implementation types, which @interfaceObject requires.
        if (
          interfaceStateInGraph.version === "v1.0" &&
          interfaceStateInGraph.keys.length > 0
        ) {
          fed1SubgraphsWithInterfaceKey.push(graphName);
        }
      }

      interfaceObjectSubgraphs.sort();
      fed1SubgraphsWithInterfaceKey.sort();

      if (!definedAsInterfaceSomewhere) {
        context.reportError(
          new GraphQLError(
            `Type "${interfaceState.name}" is declared with @interfaceObject in all the subgraphs in which it is defined (it is defined in ${printSubgraphNames(
              interfaceObjectSubgraphs,
            )} but should be defined as an interface in at least one subgraph)`,
            {
              extensions: {
                code: "INTERFACE_OBJECT_USAGE_ERROR",
              },
            },
          ),
        );
        return;
      }

      if (fed1SubgraphsWithInterfaceKey.length > 0) {
        context.reportError(
          new GraphQLError(
            `The @interfaceObject directive is used on type "${interfaceState.name}" in ${printSubgraphNames(
              interfaceObjectSubgraphs,
            )}, which requires other subgraphs to resolve its type name via an interface @key. However, @key on an interface in a federation 1 subgraph does not mean it can fulfill the __typename-resolution requirement that @interfaceObject depends on. For ${printSubgraphNames(
              fed1SubgraphsWithInterfaceKey,
            )}, either upgrade them to federation 2 subgraphs or remove @key from the type.`,
            {
              extensions: {
                code: "INTERFACE_OBJECT_USAGE_ERROR",
              },
            },
          ),
        );
      }
    },
  };
}

function printSubgraphNames(names: string[]) {
  return `${names.length === 1 ? "subgraph" : "subgraphs"} ${andList(names, false, '"')}`;
}

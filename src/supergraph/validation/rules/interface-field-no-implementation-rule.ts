import { GraphQLError } from "graphql";
import { andList } from "../../../utils/format.js";
import { SupergraphVisitorMap } from "../../composition/visitor.js";
import { SupergraphState } from "../../state.js";
import { SupergraphValidationContext } from "../validation-context.js";

export function InterfaceFieldNoImplementationRule(
  context: SupergraphValidationContext,
  supergraph: SupergraphState,
): SupergraphVisitorMap {
  return {
    ObjectType(objectTypeState) {
      if (objectTypeState.interfaces.size === 0) {
        return;
      }

      for (const interfaceName of objectTypeState.interfaces) {
        const interfaceTypeState = getTypeFromSupergraph(
          supergraph,
          interfaceName,
        );

        if (!interfaceTypeState) {
          throw new Error(`Expected an interface to exist in supergraph state`);
        }

        if (interfaceTypeState.kind !== "interface") {
          // Covered by TYPE_KIND_MISMATCH rule
          return;
        }

        const nonRequiredFields: string[] = [];

        for (const [
          graph,
          interfaceStateInGraph,
        ] of interfaceTypeState.byGraph) {
          if (!interfaceStateInGraph.isInterfaceObject) {
            continue;
          }

          for (const [
            fieldName,
            interfaceFieldState,
          ] of interfaceTypeState.fields) {
            const interfaceFieldStateInGraph =
              interfaceFieldState.byGraph.get(graph);
            if (!interfaceFieldStateInGraph) {
              continue;
            }

            if (interfaceFieldStateInGraph.external) {
              continue;
            }

            nonRequiredFields.push(fieldName);
          }
        }

        for (const [
          fieldName,
          interfaceFieldState,
        ] of interfaceTypeState.fields) {
          // skip fields that are defined in interface objects or in interface entities
          if (nonRequiredFields.includes(fieldName)) {
            continue;
          }

          // TODO: detect if a field is missing in a non-entity object type definition
          if (
            objectTypeState.fields.has(fieldName) &&
            objectTypeState.isEntity
          ) {
            continue;
          }

          for (const [graph, objectTypeInGraph] of objectTypeState.byGraph) {
            // check if object in the graph, implements an interface of the same name
            if (!objectTypeInGraph.interfaces.has(interfaceName)) {
              // if not, continue
              continue;
            }

            const objectFieldState = objectTypeState.fields.get(fieldName);

            // if not, make sure it implements the field
            // if (!objectFieldState?.byGraph.has(graph)) {
            if (!objectFieldState) {
              const interfaceFieldDefinedInGraphs = Array.from(
                interfaceFieldState.byGraph.keys(),
              ).map(context.graphIdToName);
              const declaredIn =
                interfaceFieldDefinedInGraphs.length === 1
                  ? `subgraph "${interfaceFieldDefinedInGraphs[0]}"`
                  : `subgraphs ${interfaceFieldDefinedInGraphs.map((g) => `"${g}"`).join(", ")}`;

              context.reportError(
                new GraphQLError(
                  `Interface field "${interfaceName}.${fieldName}" is declared in ${declaredIn} but type "${objectTypeState.name}", which implements "${interfaceName}" in subgraph "${context.graphIdToName(graph)}" does not have field "${fieldName}".`,
                  {
                    extensions: {
                      code: "INTERFACE_FIELD_NO_IMPLEM",
                    },
                  },
                ),
              );
            }
          }
        }
      }
    },
    InterfaceType(interfaceTypeState) {
      // An interface implementing an interface has to define all fields of the implemented interface.
      // Fields added by @interfaceObject are not added to the implementing interfaces, so they may be missing.
      for (const interfaceName of interfaceTypeState.interfaces) {
        const implementedInterfaceState =
          supergraph.interfaceTypes.get(interfaceName);

        if (!implementedInterfaceState) {
          // Covered by other rules
          continue;
        }

        for (const [
          fieldName,
          implementedFieldState,
        ] of implementedInterfaceState.fields) {
          if (interfaceTypeState.fields.has(fieldName)) {
            continue;
          }

          const declaredIn = Array.from(
            implementedFieldState.byGraph.keys(),
          ).map(context.graphIdToName);
          const implementedIn = Array.from(interfaceTypeState.byGraph)
            .filter(([_, interfaceStateInGraph]) =>
              interfaceStateInGraph.interfaces.has(interfaceName),
            )
            .map(([graph]) => context.graphIdToName(graph));

          context.reportError(
            new GraphQLError(
              `Interface field "${interfaceName}.${fieldName}" is declared in ${printSubgraphNames(declaredIn)} but type "${interfaceTypeState.name}", which implements "${interfaceName}" only in ${printSubgraphNames(implementedIn)} does not have field "${fieldName}".`,
              {
                extensions: {
                  code: "INTERFACE_FIELD_NO_IMPLEM",
                },
              },
            ),
          );
        }
      }
    },
  };
}

function printSubgraphNames(names: string[]) {
  return `${names.length === 1 ? "subgraph" : "subgraphs"} ${andList(names, false, '"')}`;
}

function getTypeFromSupergraph(state: SupergraphState, name: string) {
  return (
    state.objectTypes.get(name) ??
    state.interfaceTypes.get(name) ??
    state.unionTypes.get(name)
  );
}

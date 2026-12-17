import { GraphQLError } from "graphql";
import {
  compareFederationVersions,
  parseFederationVersion,
} from "../../../specifications/federation.js";
import { andList } from "../../../utils/format.js";
import { SupergraphVisitorMap } from "../../composition/visitor.js";
import { SupergraphState } from "../../state.js";
import { SupergraphValidationContext } from "../validation-context.js";

type SubgraphUsingFeature = {
  name: string;
  version: string;
  /**
   * Names of the directives the subgraph defines.
   */
  definedDirectives: Set<string>;
};

/**
 * Directives of a core feature that are composed with @composeDirective must be defined
 * in at least one of the subgraphs that compose directives of the latest version of that feature.
 * The supergraph takes directive definitions from those subgraphs.
 */
export function ComposedDirectiveDefinitionRule(
  context: SupergraphValidationContext,
  supergraph: SupergraphState,
): SupergraphVisitorMap {
  const features = new Map<
    /* linkIdentity */ string,
    { composedDirectives: Set<string>; subgraphs: SubgraphUsingFeature[] }
  >();
  // Major versions of each feature, over every subgraph linking it.
  const majorVersions = new Map</* linkIdentity */ string, Set<number>>();

  for (const subgraph of supergraph.subgraphs.values()) {
    for (const link of subgraph.links) {
      if (!link.version) {
        continue;
      }

      let majors = majorVersions.get(link.identity);
      if (!majors) {
        majors = new Set();
        majorVersions.set(link.identity, majors);
      }
      majors.add(parseFederationVersion(link.version)[0]);

      const composedDirectives = link.imports
        .filter((im) => im.kind === "directive")
        .map((im) => (im.alias ?? im.name).replace(/^@/, ""))
        .filter((name) => subgraph.directives.get(name)?.composed === true);

      // Only subgraphs that compose directives of the feature take part.
      if (composedDirectives.length === 0) {
        continue;
      }

      let feature = features.get(link.identity);
      if (!feature) {
        feature = { composedDirectives: new Set(), subgraphs: [] };
        features.set(link.identity, feature);
      }

      for (const name of composedDirectives) {
        feature.composedDirectives.add(name);
      }

      feature.subgraphs.push({
        name: subgraph.graph.name,
        version: link.version,
        definedDirectives: new Set(subgraph.directives.keys()),
      });
    }
  }

  for (const [identity, feature] of features) {
    // A feature linked with different major versions has no latest version to take
    // definitions from: DirectiveCompositionRule reports the mismatch.
    if ((majorVersions.get(identity)?.size ?? 0) > 1) {
      continue;
    }

    const latestVersion = feature.subgraphs
      .map((subgraph) => subgraph.version)
      .reduce((latest, version) =>
        compareFederationVersions(version, latest) > 0 ? version : latest,
      );

    const subgraphsOnLatestVersion = feature.subgraphs.filter(
      (subgraph) =>
        compareFederationVersions(subgraph.version, latestVersion) === 0,
    );

    for (const directiveName of feature.composedDirectives) {
      const isDefined = subgraphsOnLatestVersion.some((subgraph) =>
        subgraph.definedDirectives.has(directiveName),
      );

      if (isDefined) {
        continue;
      }

      // Apollo composition lists the subgraphs in reverse alphabetical order.
      const subgraphNames = subgraphsOnLatestVersion
        .map((subgraph) => subgraph.name)
        .sort()
        .reverse();
      const plural = subgraphNames.length > 1;

      context.reportError(
        new GraphQLError(
          `Core feature "${identity}/${latestVersion}" in ${
            plural ? "subgraphs" : "subgraph"
          } ${andList(subgraphNames, false, '"')} ${
            plural ? "do" : "does"
          } not have a directive definition for "@${directiveName}"`,
          {
            extensions: {
              code: "DIRECTIVE_COMPOSITION_ERROR",
            },
          },
        ),
      );
    }
  }

  return {};
}

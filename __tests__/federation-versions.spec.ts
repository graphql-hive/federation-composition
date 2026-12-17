import { readFileSync } from "node:fs";
import { parse } from "graphql";
import { describe, expect, test } from "vitest";
import { composeServices } from "../src/compose.js";
import {
  compareFederationVersions,
  getLatestFederationVersion,
} from "../src/specifications/federation.js";
import { satisfiesVersionRange } from "../src/utils/version.js";
import {
  assertCompositionFailure,
  assertCompositionSuccess,
  testImplementations,
} from "./shared/testkit.js";

function usersSubgraph(
  version: string,
  {
    extraLinks = "",
    imports = `"@key"`,
    userDirectives = "",
  }: { extraLinks?: string; imports?: string; userDirectives?: string } = {},
) {
  return {
    name: "users",
    typeDefs: parse(/* GraphQL */ `
      extend schema
        @link(url: "https://specs.apollo.dev/federation/${version}", import: [${imports}])
        ${extraLinks}

      type User @key(fields: "id") ${userDirectives} {
        id: ID!
        name: String
      }

      type Query {
        user(id: ID!): User
      }
    `),
  };
}

function errorsOf(result: ReturnType<typeof composeServices>) {
  return (result.errors ?? []).map((e) => ({
    message: e.message,
    code: e.extensions?.code,
  }));
}

describe("federation version comparison", () => {
  test("compares minor numbers numerically", () => {
    expect(compareFederationVersions("v2.10", "v2.9")).toBeGreaterThan(0);
    expect(compareFederationVersions("v2.9", "v2.10")).toBeLessThan(0);
    expect(compareFederationVersions("v2.10", "v2.10")).toBe(0);
    expect(compareFederationVersions("v2.0", "v1.0")).toBeGreaterThan(0);
  });

  test("satisfiesVersionRange", () => {
    expect(satisfiesVersionRange("v2.10", ">= v2.8")).toBe(true);
    expect(satisfiesVersionRange("v2.12", ">= v2.3")).toBe(true);
    expect(satisfiesVersionRange("v2.10", "< v2.3")).toBe(false);
    expect(satisfiesVersionRange("v2.2", "< v2.3")).toBe(true);
    expect(satisfiesVersionRange("v2.0", "> v1.0")).toBe(true);
    expect(satisfiesVersionRange("v1.0", "> v1.0")).toBe(false);
    expect(satisfiesVersionRange("v2.7", ">= v2.7")).toBe(true);
  });

  test("latest federation version is v2.14", () => {
    expect(getLatestFederationVersion()).toBe("v2.14");
  });
});

testImplementations((api) => {
  test.each(["v2.10", "v2.11", "v2.12", "v2.13", "v2.14"])(
    "composes with %s using join v0.5",
    (version) => {
      const result = api.composeServices([usersSubgraph(version)]);
      assertCompositionSuccess(result);
      expect(result.supergraphSdl).toContain(
        `@link(url: "https://specs.apollo.dev/join/v0.5", for: EXECUTION)`,
      );
    },
  );

  test("v2.10 is above v2.9 (v2.3+ features are available)", () => {
    const result = api.composeServices([
      {
        name: "nodes",
        typeDefs: parse(/* GraphQL */ `
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.10"
              import: ["@key"]
            )

          interface Node @key(fields: "id") {
            id: ID!
          }

          type User implements Node @key(fields: "id") {
            id: ID!
          }

          type Query {
            nodes: [Node]
          }
        `),
      },
      {
        name: "users",
        typeDefs: parse(/* GraphQL */ `
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.10"
              import: ["@key", "@interfaceObject"]
            )

          type Node @key(fields: "id") @interfaceObject {
            id: ID!
            name: String
          }

          type Query {
            node(id: ID!): Node
          }
        `),
      },
    ]);
    assertCompositionSuccess(result);
  });

  test("@cacheTag is unknown before v2.12", () => {
    const result = api.composeServices([
      usersSubgraph("v2.11", { imports: `"@key", "@cacheTag"` }),
    ]);
    assertCompositionFailure(result);
    expect(errorsOf(result)).toContainEqual({
      message: `[users] Cannot import unknown element "@cacheTag".`,
      code: "INVALID_LINK_DIRECTIVE_USAGE",
    });
  });
});

describe("unsupported features (guild only)", () => {
  test("versions above v2.14 are rejected", () => {
    const result = composeServices([usersSubgraph("v2.15")]);
    assertCompositionFailure(result);
    expect(errorsOf(result)).toContainEqual({
      message:
        "[users] Invalid version v2.15 for the federation feature in @link directive on schema",
      code: "UNKNOWN_FEDERATION_LINK_VERSION",
    });
  });

  test("@cacheTag is not supported", () => {
    const imported = composeServices([
      usersSubgraph("v2.12", {
        imports: `"@key", "@cacheTag"`,
        userDirectives: `@cacheTag(format: "user-{$key.id}")`,
      }),
    ]);
    assertCompositionFailure(imported);
    expect(errorsOf(imported)).toContainEqual({
      message: "[users] @cacheTag is not yet supported.",
      code: "UNSUPPORTED_FEATURE",
    });

    // The namespaced form, without an import.
    const namespaced = composeServices([
      usersSubgraph("v2.12", {
        userDirectives: `@federation__cacheTag(format: "user")`,
      }),
    ]);
    assertCompositionFailure(namespaced);
    expect(errorsOf(namespaced)).toContainEqual({
      message: "[users] @cacheTag is not yet supported.",
      code: "UNSUPPORTED_FEATURE",
    });
  });

  test.each(["v2.10", "v2.11", "v2.12", "v2.13", "v2.14"])(
    "Apollo Connectors are not supported (%s)",
    (version) => {
      const result = composeServices([
        usersSubgraph(version, {
          extraLinks: `@link(url: "https://specs.apollo.dev/connect/v0.1", import: ["@connect", "@source"])`,
        }),
      ]);
      assertCompositionFailure(result);
      expect(errorsOf(result)).toContainEqual({
        message:
          "[users] Apollo Connectors (https://specs.apollo.dev/connect/v0.1) are not yet supported.",
        code: "UNSUPPORTED_FEATURE",
      });
    },
  );

  test("connect link below v2.10 is not rejected as unsupported", () => {
    const result = composeServices([
      usersSubgraph("v2.9", {
        extraLinks: `@link(url: "https://specs.apollo.dev/connect/v0.1", import: ["@connect"])`,
      }),
    ]);
    expect(errorsOf(result).map((e) => e.code)).not.toContain(
      "UNSUPPORTED_FEATURE",
    );
  });

  function connectorsFixture() {
    const load = (name: string) =>
      parse(
        readFileSync(
          new URL(`./fixtures/connectors/${name}.graphql`, import.meta.url),
          "utf-8",
        ),
      );
    return [
      { name: "posts", typeDefs: load("posts") },
      { name: "users", typeDefs: load("users") },
    ] as const;
  }

  test("connectors subgraph fixture is rejected", () => {
    const result = composeServices([...connectorsFixture()]);
    assertCompositionFailure(result);
    expect(errorsOf(result)).toEqual([
      {
        message:
          "[posts] Apollo Connectors (https://specs.apollo.dev/connect/v0.1) are not yet supported.",
        code: "UNSUPPORTED_FEATURE",
      },
    ]);
  });

  test("connectors fixture without the connectors subgraph composes", () => {
    const [, users] = connectorsFixture();
    assertCompositionSuccess(composeServices([users]));
  });
});

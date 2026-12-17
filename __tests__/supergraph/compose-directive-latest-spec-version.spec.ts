import { expect, test } from "vitest";
import {
  assertCompositionFailure,
  assertCompositionSuccess,
  graphql,
  testImplementations,
} from "../shared/testkit.js";

testImplementations((api) => {
  test("subgraphs on the latest spec version do not all need to define every composed directive", () => {
    const result = api.composeServices([
      {
        name: "a",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(
              url: "https://myspecs.dev/myspec/v1.0"
              import: ["@foo", "@bar"]
            )
            @composeDirective(name: "@foo")
            @composeDirective(name: "@bar")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT
          directive @bar on FIELD_DEFINITION

          type Query {
            a: String @foo(name: "a") @bar
          }
        `,
      },
      {
        name: "b",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(url: "https://myspecs.dev/myspec/v1.0", import: ["@foo"])
            @composeDirective(name: "@foo")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT

          type Query {
            b: String @foo(name: "b")
          }
        `,
      },
    ]);

    assertCompositionSuccess(result);

    expect(result.supergraphSdl).toContainGraphQL(/* GraphQL */ `
      directive @foo(name: String!) on FIELD_DEFINITION | OBJECT
    `);
    expect(result.supergraphSdl).toContainGraphQL(/* GraphQL */ `
      directive @bar on FIELD_DEFINITION
    `);
    expect(result.supergraphSdl).toContain(
      '@link(url: "https://myspecs.dev/myspec/v1.0", import: ["@foo", "@bar"])',
    );
    expect(result.supergraphSdl).toContain('@foo(name: "a") @bar');
    expect(result.supergraphSdl).toContain('@foo(name: "b")');
  });

  test("a composed directive defined in only one of several subgraphs on the latest spec version", () => {
    const result = api.composeServices([
      {
        name: "a",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(
              url: "https://myspecs.dev/myspec/v1.0"
              import: ["@foo", "@bar"]
            )
            @composeDirective(name: "@foo")
            @composeDirective(name: "@bar")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT
          directive @bar on FIELD_DEFINITION

          type Query {
            a: String @foo(name: "a") @bar
          }
        `,
      },
      {
        name: "b",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(url: "https://myspecs.dev/myspec/v1.0", import: ["@foo"])
            @composeDirective(name: "@foo")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT

          type Query {
            b: String @foo(name: "b")
          }
        `,
      },
      {
        name: "c",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(url: "https://myspecs.dev/myspec/v1.0", import: ["@foo"])
            @composeDirective(name: "@foo")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT

          type Query {
            c: String @foo(name: "c")
          }
        `,
      },
    ]);

    assertCompositionSuccess(result);

    expect(result.supergraphSdl).toContainGraphQL(/* GraphQL */ `
      directive @bar on FIELD_DEFINITION
    `);
  });

  test("a subgraph on the latest spec version may define a directive that only an older-version subgraph composes", () => {
    const result = api.composeServices([
      {
        name: "a",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(
              url: "https://myspecs.dev/myspec/v1.1"
              import: ["@foo", "@bar"]
            )
            @composeDirective(name: "@foo")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT
          directive @bar on FIELD_DEFINITION

          type Query {
            a: String @foo(name: "a")
          }
        `,
      },
      {
        name: "b",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(
              url: "https://myspecs.dev/myspec/v1.0"
              import: ["@foo", "@bar"]
            )
            @composeDirective(name: "@foo")
            @composeDirective(name: "@bar")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT
          directive @bar on FIELD_DEFINITION

          type Query {
            b: String @foo(name: "b") @bar
          }
        `,
      },
    ]);

    assertCompositionSuccess(result);

    expect(result.supergraphSdl).toContain(
      '@link(url: "https://myspecs.dev/myspec/v1.1", import: ["@foo", "@bar"])',
    );
    expect(result.supergraphSdl).toContainGraphQL(/* GraphQL */ `
      directive @bar on FIELD_DEFINITION
    `);
  });

  test("subgraphs on an older spec version do not need to define directives composed by the latest version", () => {
    const result = api.composeServices([
      {
        name: "a",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(
              url: "https://myspecs.dev/myspec/v1.1"
              import: ["@foo", "@bar"]
            )
            @composeDirective(name: "@foo")
            @composeDirective(name: "@bar")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT
          directive @bar on FIELD_DEFINITION

          type Query {
            a: String @foo(name: "a") @bar
          }
        `,
      },
      {
        name: "b",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(url: "https://myspecs.dev/myspec/v1.0", import: ["@foo"])
            @composeDirective(name: "@foo")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT

          type Query {
            b: String @foo(name: "b")
          }
        `,
      },
    ]);

    assertCompositionSuccess(result);

    expect(result.supergraphSdl).toContain(
      '@link(url: "https://myspecs.dev/myspec/v1.1", import: ["@foo", "@bar"])',
    );
  });

  test("error when no subgraph on the latest spec version defines a composed directive", () => {
    const result = api.composeServices([
      {
        name: "a",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(url: "https://myspecs.dev/myspec/v1.1", import: ["@foo"])
            @composeDirective(name: "@foo")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT

          type Query {
            a: String @foo(name: "a")
          }
        `,
      },
      {
        name: "b",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(
              url: "https://myspecs.dev/myspec/v1.0"
              import: ["@foo", "@bar"]
            )
            @composeDirective(name: "@foo")
            @composeDirective(name: "@bar")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT
          directive @bar on FIELD_DEFINITION

          type Query {
            b: String @foo(name: "b") @bar
          }
        `,
      },
    ]);

    assertCompositionFailure(result);
    expect(result.errors).toEqual([
      expect.objectContaining({
        message:
          'Core feature "https://myspecs.dev/myspec/v1.1" in subgraph "a" does not have a directive definition for "@bar"',
        extensions: expect.objectContaining({
          code: "DIRECTIVE_COMPOSITION_ERROR",
        }),
      }),
    ]);
  });

  test("error lists every subgraph on the latest spec version when none defines a composed directive", () => {
    const result = api.composeServices([
      {
        name: "z",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(url: "https://myspecs.dev/myspec/v1.1", import: ["@foo"])
            @composeDirective(name: "@foo")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT

          type Query {
            z: String @foo(name: "z")
          }
        `,
      },
      {
        name: "a",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(url: "https://myspecs.dev/myspec/v1.1", import: ["@foo"])
            @composeDirective(name: "@foo")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT

          type Query {
            a: String @foo(name: "a")
          }
        `,
      },
      {
        name: "b",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(
              url: "https://myspecs.dev/myspec/v1.0"
              import: ["@foo", "@bar"]
            )
            @composeDirective(name: "@foo")
            @composeDirective(name: "@bar")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT
          directive @bar on FIELD_DEFINITION

          type Query {
            b: String @foo(name: "b") @bar
          }
        `,
      },
    ]);

    assertCompositionFailure(result);
    expect(result.errors).toEqual([
      expect.objectContaining({
        message:
          'Core feature "https://myspecs.dev/myspec/v1.1" in subgraphs "z" and "a" do not have a directive definition for "@bar"',
        extensions: expect.objectContaining({
          code: "DIRECTIVE_COMPOSITION_ERROR",
        }),
      }),
    ]);
  });

  test("error lists every subgraph on the latest spec version, in reverse alphabetical order", () => {
    const result = api.composeServices([
      {
        name: "m",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(url: "https://myspecs.dev/myspec/v1.1", import: ["@foo"])
            @composeDirective(name: "@foo")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT

          type Query {
            m: String @foo(name: "m")
          }
        `,
      },
      {
        name: "z",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(url: "https://myspecs.dev/myspec/v1.1", import: ["@foo"])
            @composeDirective(name: "@foo")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT

          type Query {
            z: String @foo(name: "z")
          }
        `,
      },
      {
        name: "a",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(url: "https://myspecs.dev/myspec/v1.1", import: ["@foo"])
            @composeDirective(name: "@foo")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT

          type Query {
            a: String @foo(name: "a")
          }
        `,
      },
      {
        name: "b",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(
              url: "https://myspecs.dev/myspec/v1.0"
              import: ["@foo", "@bar"]
            )
            @composeDirective(name: "@foo")
            @composeDirective(name: "@bar")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT
          directive @bar on FIELD_DEFINITION

          type Query {
            b: String @foo(name: "b") @bar
          }
        `,
      },
    ]);

    assertCompositionFailure(result);
    expect(result.errors).toEqual([
      expect.objectContaining({
        message:
          'Core feature "https://myspecs.dev/myspec/v1.1" in subgraphs "z", "m" and "a" do not have a directive definition for "@bar"',
        extensions: expect.objectContaining({
          code: "DIRECTIVE_COMPOSITION_ERROR",
        }),
      }),
    ]);
  });

  test("error when a subgraph composes a directive it does not define", () => {
    const result = api.composeServices([
      {
        name: "a",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(
              url: "https://myspecs.dev/myspec/v1.0"
              import: ["@foo", "@bar"]
            )
            @composeDirective(name: "@foo")
            @composeDirective(name: "@bar")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT

          type Query {
            a: String @foo(name: "a")
          }
        `,
      },
      {
        name: "b",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(url: "https://myspecs.dev/myspec/v1.0", import: ["@foo"])
            @composeDirective(name: "@foo")

          directive @foo(name: String!) on FIELD_DEFINITION | OBJECT

          type Query {
            b: String @foo(name: "b")
          }
        `,
      },
    ]);

    assertCompositionFailure(result);
    expect(result.errors).toContainEqual(
      expect.objectContaining({
        message: expect.stringContaining(
          'Could not find matching directive definition for argument to @composeDirective "@bar" in subgraph "a".',
        ),
        extensions: expect.objectContaining({
          code: "DIRECTIVE_COMPOSITION_ERROR",
        }),
      }),
    );
  });

  test("only the major version mismatch is reported when a feature is linked with different major versions", () => {
    const result = api.composeServices([
      {
        name: "a",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(
              url: "https://myspecs.dev/casing/v1.1"
              import: ["@lowercase"]
            )
            @composeDirective(name: "@lowercase")

          directive @lowercase on FIELD_DEFINITION

          type Query {
            a: String @lowercase
          }
        `,
      },
      {
        name: "b",
        typeDefs: graphql`
          extend schema
            @link(
              url: "https://specs.apollo.dev/federation/v2.3"
              import: ["@key", "@composeDirective"]
            )
            @link(
              url: "https://myspecs.dev/casing/v2.3"
              import: ["@uppercase"]
            )
            @composeDirective(name: "@uppercase")

          directive @uppercase on FIELD_DEFINITION

          type Query {
            b: String @uppercase
          }
        `,
      },
    ]);

    assertCompositionFailure(result);
    expect(result.errors).toEqual([
      expect.objectContaining({
        message:
          'Core feature "https://myspecs.dev/casing" requested to be merged has major version mismatch across subgraphs',
        extensions: expect.objectContaining({
          code: "DIRECTIVE_COMPOSITION_ERROR",
        }),
      }),
    ]);
  });
});

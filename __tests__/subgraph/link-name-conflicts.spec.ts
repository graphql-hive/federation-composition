import { describe, expect, test } from "vitest";
import {
  assertCompositionFailure,
  assertCompositionSuccess,
  graphql,
  testImplementations,
} from "../shared/testkit.js";

testImplementations((api) => {
  describe("conflicting feature namespaces", () => {
    test("two features with the same name", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/foo/v1.0")
              @link(url: "https://b.dev/foo/v1.0")

            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Cannot link feature https://b.dev/foo as "foo" since another feature "https://a.dev/foo" already uses that alias. Please rename the feature to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("a feature renamed with as: to the name of another feature", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/foo/v1.0")
              @link(url: "https://b.dev/bar/v1.0", as: "foo")

            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Cannot link feature https://b.dev/bar as "foo" since another feature "https://a.dev/foo" already uses that alias. Please rename the feature to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("a feature with the same name as the federation spec", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/federation/v1.0")

            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Cannot link feature https://a.dev/federation as "federation" since another feature "https://specs.apollo.dev/federation" already uses that alias. Please rename the feature to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("a feature with the same name as the implicitly linked link spec", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/link/v1.0")

            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Cannot link feature https://a.dev/link as "link" since another feature "https://specs.apollo.dev/link" already uses that alias. Please rename the feature to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("renaming one of the features with as: resolves the conflict", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/foo/v1.0")
              @link(url: "https://b.dev/foo/v1.0", as: "bfoo")

            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionSuccess(result);
    });
  });

  describe("conflicting imports", () => {
    test("the same directive imported from two features", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/aspec/v1.0", import: ["@bar"])
              @link(url: "https://b.dev/bspec/v1.0", import: ["@bar"])

            directive @bar on FIELD_DEFINITION
            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Cannot import "@bar" from feature "https://b.dev/bspec" since it was previously imported from feature "https://a.dev/aspec". Please rename the import to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("the same type imported from two features", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/aspec/v1.0", import: ["Baz"])
              @link(url: "https://b.dev/bspec/v1.0", import: ["Baz"])

            scalar Baz
            type Query {
              a: Baz
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Cannot import "Baz" from feature "https://b.dev/bspec" since it was previously imported from feature "https://a.dev/aspec". Please rename the import to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("an import renamed with as: to a name imported from another feature", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/aspec/v1.0", import: ["@bar"])
              @link(
                url: "https://b.dev/bspec/v1.0"
                import: [{ name: "@qux", as: "@bar" }]
              )

            directive @bar on FIELD_DEFINITION
            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Cannot import "@qux" as "@bar" from feature "https://b.dev/bspec" since it was previously imported from feature "https://a.dev/aspec". Please rename the import to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("a directive also imported from the federation spec", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/aspec/v1.0", import: ["@key"])

            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Cannot import "@key" from feature "https://a.dev/aspec" since it was previously imported from feature "https://specs.apollo.dev/federation". Please rename the import to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("a type also imported from the link spec", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/link/v1.0"
                import: ["Import"]
              )
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/aspec/v1.0", import: ["Import"])

            scalar Import
            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Cannot import "Import" from feature "https://a.dev/aspec" since it was previously imported from feature "https://specs.apollo.dev/link". Please rename the import to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("renaming one of the imports with as: resolves the conflict", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/aspec/v1.0", import: ["@bar"])
              @link(
                url: "https://b.dev/bspec/v1.0"
                import: [{ name: "@bar", as: "@bbar" }]
              )

            directive @bar on FIELD_DEFINITION
            directive @bbar on FIELD_DEFINITION
            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionSuccess(result);
    });

    test("a federation directive that is not imported from the federation spec can be imported from another feature", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/aspec/v1.0", import: ["@shareable"])

            directive @shareable on FIELD_DEFINITION
            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionSuccess(result);
    });

    test("a directive and a type with the same name can be imported from different features", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/aspec/v1.0", import: ["@baz"])
              @link(url: "https://b.dev/bspec/v1.0", import: ["Baz"])

            scalar Baz
            directive @baz on FIELD_DEFINITION
            type Query {
              a: Baz
            }
          `,
        },
      ]);

      assertCompositionSuccess(result);
    });

    test("the same directive can be imported from different features in different subgraphs", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/aspec/v1.0", import: ["@bar"])

            directive @bar on FIELD_DEFINITION
            type Query {
              a: String
            }
          `,
        },
        {
          name: "b",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://b.dev/bspec/v1.0", import: ["@bar"])

            directive @bar on FIELD_DEFINITION
            type Query {
              b: String
            }
          `,
        },
      ]);

      assertCompositionSuccess(result);

      // Neither directive is composed, so the supergraph links neither feature.
      expect(result.supergraphSdl).not.toContain("https://a.dev/aspec");
      expect(result.supergraphSdl).not.toContain("https://b.dev/bspec");
    });
  });

  describe("imports confused with namespaced names of another feature", () => {
    test("a directive with the name of another feature's root directive", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/aspec/v1.0", import: ["@foo"])
              @link(url: "https://b.dev/foo/v1.0")

            directive @foo on FIELD_DEFINITION
            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Cannot import "@foo" from feature "https://a.dev/aspec" since it can be confused with a namespaced name from another linked feature "https://b.dev/foo". Please rename the import or feature to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("a directive with the name of the root directive of a feature linked earlier", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://b.dev/foo/v1.0")
              @link(url: "https://a.dev/aspec/v1.0", import: ["@foo"])

            directive @foo on FIELD_DEFINITION
            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Cannot import "@foo" from feature "https://a.dev/aspec" since it can be confused with a namespaced name from another linked feature "https://b.dev/foo". Please rename the import or feature to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("a directive with the name of the root directive of a feature renamed with as:", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/aspec/v1.0", import: ["@bar"])
              @link(url: "https://b.dev/bspec/v1.0", as: "bar")

            directive @bar on FIELD_DEFINITION
            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Cannot import "@bar" from feature "https://a.dev/aspec" since it can be confused with a namespaced name from another linked feature "https://b.dev/bspec". Please rename the import or feature to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("an import renamed with as: to another feature's root directive", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(
                url: "https://a.dev/aspec/v1.0"
                import: [{ name: "@bar", as: "@foo" }]
              )
              @link(url: "https://b.dev/foo/v1.0")

            directive @foo on FIELD_DEFINITION
            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Cannot import "@bar" as "@foo" from feature "https://a.dev/aspec" since it can be confused with a namespaced name from another linked feature "https://b.dev/foo". Please rename the import or feature to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("a directive with another feature's namespace prefix", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/aspec/v1.0", import: ["@foo__x"])
              @link(url: "https://b.dev/foo/v1.0")

            directive @foo__x on FIELD_DEFINITION
            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Cannot import "@foo__x" from feature "https://a.dev/aspec" since it can be confused with a namespaced name from another linked feature "https://b.dev/foo". Please rename the import or feature to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("a type with another feature's namespace prefix", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/aspec/v1.0", import: ["foo__Bar"])
              @link(url: "https://b.dev/foo/v1.0")

            scalar foo__Bar
            type Query {
              a: foo__Bar
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Cannot import "foo__Bar" from feature "https://a.dev/aspec" since it can be confused with a namespaced name from another linked feature "https://b.dev/foo". Please rename the import or feature to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("@link imported from another feature", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/aspec/v1.0", import: ["@link"])

            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Cannot import "@link" from feature "https://a.dev/aspec" since it can be confused with a namespaced name from another linked feature "https://specs.apollo.dev/link". Please rename the import or feature to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("@federation imported from another feature", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/aspec/v1.0", import: ["@federation"])

            directive @federation on FIELD_DEFINITION
            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Cannot import "@federation" from feature "https://a.dev/aspec" since it can be confused with a namespaced name from another linked feature "https://specs.apollo.dev/federation". Please rename the import or feature to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("a feature can import its own root directive", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/foo/v1.0", import: ["@foo"])

            directive @foo on FIELD_DEFINITION
            type Query {
              a: String @foo
            }
          `,
        },
      ]);

      assertCompositionSuccess(result);
    });

    test("a type with the name of another feature's namespace", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/aspec/v1.0", import: ["foo"])
              @link(url: "https://b.dev/foo/v1.0")

            scalar foo
            type Query {
              a: foo
            }
          `,
        },
      ]);

      assertCompositionSuccess(result);
    });
  });

  describe("standalone tag and inaccessible specs", () => {
    test("@tag imported from both the federation spec and the tag spec", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@tag"]
              )
              @link(url: "https://specs.apollo.dev/tag/v0.2", import: ["@tag"])

            type Query {
              a: String @tag(name: "x")
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Please import "@tag" from the feature "https://specs.apollo.dev/federation" instead of using "https://specs.apollo.dev/tag" to avoid potential unexpected behavior in the future.',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("@tag imported from the federation spec while the tag spec is linked", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@tag"]
              )
              @link(url: "https://specs.apollo.dev/tag/v0.2")

            type Query {
              a: String @tag(name: "x")
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Please import "@tag" from the feature "https://specs.apollo.dev/federation" instead of using "https://specs.apollo.dev/tag" to avoid potential unexpected behavior in the future.',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("@tag imported from the federation spec while the tag spec is linked earlier", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(url: "https://specs.apollo.dev/tag/v0.2", import: ["@tag"])
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@tag"]
              )

            type Query {
              a: String @tag(name: "x")
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Please import "@tag" from the feature "https://specs.apollo.dev/federation" instead of using "https://specs.apollo.dev/tag" to avoid potential unexpected behavior in the future.',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("@tag imported from the federation spec and from the tag spec renamed with as:", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@tag"]
              )
              @link(
                url: "https://specs.apollo.dev/tag/v0.2"
                as: "t"
                import: ["@tag"]
              )

            type Query {
              a: String @tag(name: "x")
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Please import "@tag" from the feature "https://specs.apollo.dev/federation" instead of using "https://specs.apollo.dev/tag" to avoid potential unexpected behavior in the future.',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("@inaccessible imported from the federation spec while the inaccessible spec is linked", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@inaccessible"]
              )
              @link(url: "https://specs.apollo.dev/inaccessible/v0.2")

            type Query {
              a: String
              b: String @inaccessible
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Please import "@inaccessible" from the feature "https://specs.apollo.dev/federation" instead of using "https://specs.apollo.dev/inaccessible" to avoid potential unexpected behavior in the future.',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("@inaccessible imported from both the federation spec and the inaccessible spec", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@inaccessible"]
              )
              @link(
                url: "https://specs.apollo.dev/inaccessible/v0.2"
                import: ["@inaccessible"]
              )

            type Query {
              a: String
              b: String @inaccessible
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Please import "@inaccessible" from the feature "https://specs.apollo.dev/federation" instead of using "https://specs.apollo.dev/inaccessible" to avoid potential unexpected behavior in the future.',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("the standalone spec linked first is reported when both are linked", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@tag", "@inaccessible"]
              )
              @link(url: "https://specs.apollo.dev/inaccessible/v0.2")
              @link(url: "https://specs.apollo.dev/tag/v0.2")

            type Query {
              a: String @tag(name: "x")
              b: String @inaccessible
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Please import "@inaccessible" from the feature "https://specs.apollo.dev/federation" instead of using "https://specs.apollo.dev/inaccessible" to avoid potential unexpected behavior in the future.',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("@tag imported from the federation spec while the tag spec is renamed with as:", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@tag"]
              )
              @link(url: "https://specs.apollo.dev/tag/v0.2", as: "t")

            type Query {
              a: String @tag(name: "x")
            }
          `,
        },
      ]);

      assertCompositionSuccess(result);
    });
  });

  describe("reporting", () => {
    test("only the first conflict of a subgraph is reported", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/foo/v1.0", import: ["@bar"])
              @link(url: "https://b.dev/foo/v1.0", import: ["@bar"])

            directive @bar on FIELD_DEFINITION
            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Cannot link feature https://b.dev/foo as "foo" since another feature "https://a.dev/foo" already uses that alias. Please rename the feature to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("conflicts are reported in the order of the @link directives", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/aspec/v1.0", import: ["@bar"])
              @link(url: "https://b.dev/bspec/v1.0", import: ["@bar"])
              @link(url: "https://c.dev/foo/v1.0")
              @link(url: "https://d.dev/foo/v1.0")

            directive @bar on FIELD_DEFINITION
            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message:
            '[a] Cannot import "@bar" from feature "https://b.dev/bspec" since it was previously imported from feature "https://a.dev/aspec". Please rename the import to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      ]);
    });

    test("every subgraph reports its own conflict", () => {
      const result = api.composeServices([
        {
          name: "b",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/foo/v1.0")
              @link(url: "https://b.dev/foo/v1.0")

            type Query {
              b: String
            }
          `,
        },
        {
          name: "a",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
              @link(url: "https://a.dev/aspec/v1.0", import: ["@bar"])
              @link(url: "https://b.dev/bspec/v1.0", import: ["@bar"])

            directive @bar on FIELD_DEFINITION
            type Query {
              a: String
            }
          `,
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toHaveLength(2);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          message:
            '[b] Cannot link feature https://b.dev/foo as "foo" since another feature "https://a.dev/foo" already uses that alias. Please rename the feature to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      );
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          message:
            '[a] Cannot import "@bar" from feature "https://b.dev/bspec" since it was previously imported from feature "https://a.dev/aspec". Please rename the import to avoid conflicts via "as".',
          extensions: expect.objectContaining({
            code: "INVALID_LINK_DIRECTIVE_USAGE",
          }),
        }),
      );
    });
  });
});

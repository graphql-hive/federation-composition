import {
  compareFederationVersions,
  FederationVersion,
} from "../specifications/federation.js";

type UnsupportedVersion = "v2.7" | "v2.8";

export function satisfiesVersionRange(
  version: FederationVersion,
  range: `${"<" | ">=" | ">"} ${FederationVersion | UnsupportedVersion}`,
) {
  const [sign, ver] = range.split(" ") as [
    "<" | ">=" | ">",
    FederationVersion | UnsupportedVersion,
  ];
  const comparison = compareFederationVersions(version, ver);

  if (sign === "<") {
    return comparison < 0;
  }

  if (sign === ">") {
    return comparison > 0;
  }

  return comparison >= 0;
}

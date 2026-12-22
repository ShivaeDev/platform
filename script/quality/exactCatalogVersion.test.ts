import { expect } from "vitest";
import { exactCatalogVersion } from "#quality/exactCatalogVersion.ts";
import { repositoryHas, ruleKit } from "#quality/test-support/ruleKit.ts";

const WORKSPACE = `catalog: # what every package installs
  exact: "4.0.4" # quoted, with a comment
  prerelease: 4.0.0-rc.1
  build: '1.2.3+build.4'
  alias: npm:other@1.2.3
  caret: ^4.0.4 # reported
  tag: latest # reported
  protocol: workspace:* # reported
  partial: "4.0" # reported
  aliasRange: npm:effect@^4.0.4 # reported
catalogs:
  stable:
    exact: 4.0.4
    tilde: ~4.0.4 # reported
allowBuilds:
  esbuild: true
overrides:
  exact: catalog:
`;

ruleKit.it(
	"every entry of the default and the named catalogs is one exact version",
	[repositoryHas({ content: WORKSPACE, path: "pnpm-workspace.yaml" })],
	function* ({ check }) {
		const reported = WORKSPACE.split("\n").flatMap((text, index) => (text.endsWith("# reported") ? [index + 1] : []));

		expect(yield* check(exactCatalogVersion)).toStrictEqual(
			reported.map((line) => ({ file: "pnpm-workspace.yaml", line, message: expect.stringContaining("is not an exact version") })),
		);
	},
);

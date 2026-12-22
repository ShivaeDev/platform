import { expect } from "vitest";
import { repositoryHas, ruleKit } from "#quality/test-support/ruleKit.ts";
import { workspaceSection } from "#quality/workspaceSection.ts";

ruleKit.it(
	"a catalog or override section written on its heading's line, where the other rules cannot read it, is reported",
	[
		repositoryHas({
			content: "catalog: # every package\n  effect: 4.0.4\n'catalog': { effect: ^4.0.0 }\ncatalogs: {}\n\"overrides\": {}\npackages: [packages/*]\n",
			path: "pnpm-workspace.yaml",
		}),
	],
	function* ({ check }) {
		expect(yield* check(workspaceSection)).toStrictEqual(
			[
				["catalog", 3],
				["catalogs", 4],
				["overrides", 5],
			].map(([key, line]) => ({ file: "pnpm-workspace.yaml", line, message: expect.stringContaining(`"${key}" holds an inline value`) })),
		);
	},
);

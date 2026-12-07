import { importStory, repositoryHas } from "#test/importStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const WORKSPACE = { content: "packages:\n  - packages/*\n  - '!packages/example'\n", path: "pnpm-workspace.yaml" };

const WEB = { content: '{"name":"@demo/web"}', path: "packages/web/package.json" };

importStory.it(
	"the workspace leaves out a member folder that pnpm-workspace.yaml excludes",
	[repositoryHas(WORKSPACE, WEB, { content: '{"name":"@demo/example"}', path: "packages/example/package.json" })],
	function* ({ workspaceMembers }) {
		yield* assertThat(yield* workspaceMembers(), (actual) => actual.toEqual([{ directory: "packages/web", name: "@demo/web" }]));
	},
);

importStory.it(
	"the workspace leaves out a member manifest without a name",
	[repositoryHas(WORKSPACE, WEB, { content: '{"private":true}', path: "packages/unnamed/package.json" })],
	function* ({ workspaceMembers }) {
		yield* assertThat(yield* workspaceMembers(), (actual) => actual.toEqual([{ directory: "packages/web", name: "@demo/web" }]));
	},
);

for (const [problem, content, refusal] of [
	["a tab-indented catalog", "packages:\n  - packages/*\ncatalog:\n\teffect: 4.2.0\n", "Tabs cannot be used for YAML indentation at line 4"],
	[
		"an unquoted negated pattern, which YAML reads as a tag",
		"packages:\n  - packages/*\n  - !packages/example\n",
		"Unsupported YAML tag '!packages/example'",
	],
	["a pattern that is not a string", "packages:\n  - packages/*\n  - 1\n", "expected packages to be a list of strings (packages.1: Expected string)"],
] as const) {
	importStory.it(
		`the workspace refuses a pnpm-workspace.yaml with ${problem}, naming the problem, instead of reading the packages list around it`,
		[repositoryHas({ content, path: "pnpm-workspace.yaml" }, WEB)],
		function* ({ workspaceRefusal }) {
			yield* assertThat(yield* workspaceRefusal(), (actual) => actual.toContain(`pnpm-workspace.yaml: ${refusal}`));
		},
	);
}

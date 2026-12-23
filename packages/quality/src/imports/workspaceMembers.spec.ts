import { importStory, repositoryHas } from "#test/importStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const WEB = { content: '{"name":"@demo/web"}', path: "packages/web/package.json" };

importStory.it(
	"the workspace leaves out a member folder that pnpm-workspace.yaml excludes and a member manifest without a name",
	[
		repositoryHas(
			WEB,
			{ content: "packages:\n  - packages/*\n  - '!packages/example'\n", path: "pnpm-workspace.yaml" },
			{ content: '{"name":"@demo/example"}', path: "packages/example/package.json" },
			{ content: '{"private":true}', path: "packages/unnamed/package.json" },
		),
	],
	function* ({ workspaceMembers }) {
		yield* assertThat(yield* workspaceMembers(), (actual) => actual.toEqual([{ directory: "packages/web", name: "@demo/web" }]));
	},
);

importStory.it(
	"the workspace refuses an unquoted negated pattern, which YAML reads as a tag, instead of reading the packages list around it",
	[repositoryHas({ content: "packages:\n  - packages/*\n  - !packages/example\n", path: "pnpm-workspace.yaml" }, WEB)],
	function* ({ workspaceRefusal }) {
		yield* assertThat(yield* workspaceRefusal(), (actual) => actual.toContain("pnpm-workspace.yaml: Unsupported YAML tag '!packages/example'"));
	},
);

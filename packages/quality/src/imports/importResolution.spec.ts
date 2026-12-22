import { fixtureTree } from "#test/fixtureTree.ts";
import { importStory, repositoryHolds, workspaceInstalled } from "#test/importStory.ts";
import { assertThat } from "#testing/assertThat.ts";

importStory.it(
	"the import graph leads each import to its file or its package and leaves out a missing file, which the type checker reports",
	[repositoryHolds(fixtureTree("resolution")), workspaceInstalled("@demo/shared", "packages/shared")],
	function* ({ importsOf, mapsImports }) {
		yield* mapsImports();

		yield* assertThat(yield* importsOf("src/main.ts"), (actual) =>
			actual.toEqual([
				"src/aliased.ts",
				"src/lib/imported.ts",
				"packages/shared/src/index.ts",
				"src/config.json",
				"src/main.css",
				"src/logo.svg",
				"not-installed/host",
				"src/lazy.ts",
			]),
		);
	},
);

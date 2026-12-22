import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { application } from "#test/application.ts";
import { appAdds, generated } from "#test/traits.ts";

application.it(
	"create-app resource refuses to run outside an app, a name that leaves the module folder and files that are already there, names them all and writes nothing",
	[
		generated("my-app", "--no-git", "--minimal"),
		appAdds("src/modules/bookmarks/Bookmarks.ts", "custom module\n"),
		appAdds("src/modules/bookmarks/model.ts", "custom model\n"),
	],
	function* ({ addResource, addResourceOutsideApp, workspaceFiles }) {
		const files = yield* workspaceFiles();

		yield* outcomes([
			[
				"outside an app",
				() => addResourceOutsideApp("bookmarks"),
				"create-app: Run create-app resource from a generated app (.create-app.json is missing).",
			],
			[
				"a parent path",
				() => addResource("../escaped"),
				"create-app: Use a lowercase resource name with optional hyphens, at most 63 characters long.",
			],
			[
				"existing files",
				() => addResource("bookmarks"),
				"create-app: Refusing to overwrite existing files:\nsrc/modules/bookmarks/Bookmarks.ts\nsrc/modules/bookmarks/model.ts",
			],
			["workspace", () => workspaceFiles(), files],
		]);
	},
);

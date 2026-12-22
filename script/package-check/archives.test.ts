import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { claudePluginFolder } from "#lib/test-support/claudePluginFolder.ts";
import { archives, workspaceHas } from "#package-check/test-support/archives.ts";

const claudePlugin = archives.trait("workspace", "packages/plugin is a Claude Code plugin", ({ root }) => {
	claudePluginFolder(`${root}/packages/plugin`);
});

archives.it(
	"the consumer jobs take the archives of every package, private ones too but no Claude Code plugin, and name each that does not fit their commit",
	[
		workspaceHas("addon", { name: "@example/addon", private: true, version: "0.0.0" }),
		workspaceHas("board", { name: "@example/board", version: "1.0.0" }),
		claudePlugin,
	],
	function* ({ addsPackage, changesArchive, packages, packs, verifies }) {
		yield* packs("abc");
		yield* outcomes([
			["packages", () => packages(), ["@example/addon", "@example/board"]],
			["same commit", () => verifies("abc"), []],
		]);

		yield* changesArchive("board");
		yield* addsPackage("forms");

		yield* outcomes([
			[
				"next commit",
				() => verifies("def"),
				[
					"Packed archives do not fit this commit: they were packed for commit abc, not def; @example/board changed after it was packed; @example/forms was not packed",
				],
			],
		]);
	},
);

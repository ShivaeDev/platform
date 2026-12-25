import { expect } from "vitest";
import { archives, claudePlugin, workspaceHas } from "#package-check/test-support/archives.ts";

archives.it(
	"the packed checks cover every package, private ones too but no Claude Code plugin",
	[
		workspaceHas("addon", { name: "@example/addon", private: true, version: "0.0.0" }),
		workspaceHas("board", { name: "@example/board", version: "1.0.0" }),
		claudePlugin,
	],
	function* ({ packages }) {
		expect(yield* packages()).toStrictEqual(["@example/addon", "@example/board"]);
	},
);

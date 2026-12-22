import { expect } from "vitest";
import { archiveHolds, archives, workspaceHas } from "#package-check/test-support/archives.ts";
import { faultyBoard, faultyFiles, soundBoard, soundFiles, ungeneratedFiles } from "#package-check/test-support/board.ts";

archives.it(
	"the release job names everything that is missing from a packed archive or does not belong in it",
	[archiveHolds(faultyBoard, faultyFiles)],
	function* ({ checksArchive }) {
		expect(yield* checksArchive()).toStrictEqual([
			"@example/board: dependencies.effect is not exact: ^4.0.0",
			"@example/board: executable needs @effect/platform-node-shared as an exact peer at 4.0.0",
			"@example/board: dist/cli.d.ts imports #error, whose target ./dist/error.js is not packed",
			"@example/board: dist/cli.js imports #error, whose target ./dist/error.js is not packed",
			"@example/board: dist/cli.js imports #gone, which no imports entry declares",
			"@example/board: missing manifest target ./dist/library.js",
			"@example/board: packs files that !src/drafts excludes",
			"@example/board: empty files entry CHANGELOG.md",
			"@example/board: packed test file dist/board.test.js",
			"@example/board: dist/cli.js.map references missing src/cli.ts",
			"@example/board: packs src/generated/old.ts without dist/generated/old.js",
		]);
	},
);

archives.it(
	"the release job refuses a package that defines modules but was packed before their files were generated",
	[archiveHolds({ name: "@example/board", version: "1.0.0" }, ungeneratedFiles)],
	function* ({ checksArchive }) {
		expect(yield* checksArchive()).toStrictEqual([
			"@example/board: the packed generated files differ from a fresh generate run on the packed sources:",
			"src/generated/notes.ts is missing; run `pnpm generate`",
		]);
	},
);

archives.it(
	"an unreleased package passes with its executable, stylesheet, aliases and blocked modules, and its consumers import only what it exports",
	[workspaceHas("board", soundBoard, soundFiles)],
	function* ({ consumerEntries, packs }) {
		yield* packs("abc");

		expect(yield* consumerEntries()).toStrictEqual([
			{
				blocked: ["@example/board/loadQuery.ts", "@example/board/browser/responses/form.ts", "@example/board/server/rpc/present.ts"],
				exported: [
					{ json: false, specifier: "@example/board/board.ts" },
					{ json: false, specifier: "@example/board/browser/responses/schema.ts" },
					{ json: false, specifier: "@example/board/router.ts" },
					{ json: false, specifier: "@example/board/rpc/present.ts" },
				],
			},
		]);
	},
);

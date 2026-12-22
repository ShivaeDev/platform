import { expect } from "@effect/vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { edited, written } from "#test/edits.ts";
import { CORE, changeset } from "#test/fixture.ts";
import { applied, changeset as asked, deleted, mergingReleaseFromMain, onMain, pending, unrelatedOriginMain } from "#test/traits.ts";
import { workspace } from "#test/workspace.ts";

const NEEDS_BUMP = `refused: ${CORE}: CHANGELOG.md changes require a version bump; add .changeset/<name>.md and run releases apply.`;
const NEEDS_INPUTS = "refused: A release needs deleted pending changesets from the base; restore versions and run releases apply.";

workspace.it(
	"check refuses a release that was changed after it was applied, and says what to restore",
	[pending, onMain, applied],
	function* ({ check, checkWith, today }) {
		const day = yield* today();
		const versionDiffers = "version differs from the release plan; restore versions and rerun releases apply, including published dependents.";
		const notesDiffer = "release notes differ from releases apply; restore released history and rerun releases apply from unchanged inputs.";

		yield* outcomes([
			["the release as applied", check, "valid"],
			[
				"another version than planned",
				() => checkWith(edited("packages/core/package.json", "0.3.0", "0.4.0")),
				`refused: ${CORE}: ${versionDiffers}`,
			],
			[
				"a dependent left behind",
				() => checkWith(edited("packages/peer/package.json", '"version": "1.0.1"', '"version": "1.0.0"')),
				`refused: @test/peer: ${versionDiffers}`,
			],
			[
				"a range on the old version",
				() => checkWith(edited("packages/peer/package.json", "^0.5.1", "^0.5.0")),
				"refused: @test/peer: peerDependencies range for @test/api is ^0.5.0, but the release plan requires ^0.5.1; rerun releases apply.",
			],
			["a dropped note", () => checkWith(edited("packages/core/CHANGELOG.md", "- A new feature.\n", "")), `refused: ${CORE}: ${notesDiffer}`],
			[
				"rewritten history of a package it does not release",
				() => checkWith(edited("packages/dev/CHANGELOG.md", "Released history.", "Edited history.")),
				`refused: @test/dev: ${notesDiffer}`,
			],
			[
				"no heading for the new version",
				() => checkWith(edited("packages/core/CHANGELOG.md", `## 0.3.0 - ${day}\n`, "")),
				`refused: ${CORE}: release notes differ from releases apply; restore the new changelog heading and rerun releases apply.`,
			],
			[
				"one heading with another date",
				() => checkWith(edited("packages/core/CHANGELOG.md", day, "2026-01-02")),
				"refused: Use the same UTC release date in every new changelog heading; rerun releases apply.",
			],
			["its consumed changeset back in the folder", () => checkWith(written(".changeset/feature.md", changeset({ [CORE]: "minor" }))), NEEDS_INPUTS],
		]);
	},
);

workspace.it(
	"check refuses a release that deletes a changeset without its note",
	[pending, asked("second", { [CORE]: "patch" }, "### Fixed\n\n- A second fix.\n"), onMain, deleted(".changeset/second.md"), applied],
	function* ({ check }) {
		expect(yield* check()).toBe(
			`refused: ${CORE}: release notes differ from releases apply; restore released history and rerun releases apply from unchanged inputs.`,
		);
	},
);

workspace.it(
	"outside a release, check refuses versions and history changed by hand and accepts a changeset that is edited or withdrawn",
	[pending, asked("later", { "@test/api": "patch" }, "### Fixed\n\n- Fix API behavior.\n"), onMain],
	function* ({ check, checkWith, drops, plan }) {
		yield* outcomes([
			["a version", () => checkWith(edited("packages/core/package.json", "0.2.3", "0.2.4")), NEEDS_INPUTS],
			["released history", () => checkWith(edited("packages/core/CHANGELOG.md", "Released history.", "Edited history.")), NEEDS_BUMP],
			["an edited changeset", () => checkWith(edited(".changeset/feature.md", "A new feature.", "A better feature.")), "valid"],
		]);

		yield* drops(".changeset/feature.md");

		yield* outcomes([
			["a withdrawn changeset", check, "valid"],
			["plan", plan, ["@test/api: 0.5.0 -> 0.5.1 (patch)", "@test/optional: 1.0.0 -> 1.0.1 (patch)", "@test/peer: 1.0.0 -> 1.0.1 (patch)"]],
		]);
	},
);

workspace.it(
	"while a merge of main is not committed yet, check compares against the main being merged",
	[mergingReleaseFromMain],
	function* ({ check, checkWith }) {
		yield* outcomes([
			["the release that main made", check, "valid"],
			["released history", () => checkWith(edited("packages/core/CHANGELOG.md", "Released history.", "Edited history.")), NEEDS_BUMP],
		]);
	},
);

workspace.it(
	"check asks for a fetch when it has no base to compare with, instead of checking another one",
	[unrelatedOriginMain],
	function* ({ check }) {
		yield* outcomes([
			[
				"a base-ref that does not exist",
				() => check("missing-ref"),
				"refused: Cannot resolve changeset base missing-ref; run git fetch origin main or pass an existing base-ref with full history.",
			],
			[
				"an origin/main without common history, next to a usable local main",
				check,
				"refused: Cannot resolve changeset base origin/main; run git fetch origin main or pass an existing base-ref with full history.",
			],
		]);
	},
);

workspace.it("check refuses a package whose files leave its changelog out of npm", [], function* ({ check, checkWith }) {
	yield* outcomes([
		["every package as it is", check, "valid"],
		[
			CORE,
			() => checkWith(edited("packages/core/package.json", '"CHANGELOG.md"', '"src"')),
			`refused: ${CORE}: packages/core/package.json files leaves CHANGELOG.md out of the npm tarball. Add "CHANGELOG.md" to files.`,
		],
	]);
});

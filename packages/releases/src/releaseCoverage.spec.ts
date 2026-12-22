import { expect } from "@effect/vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { asks, edited } from "#test/edits.ts";
import { CORE } from "#test/fixture.ts";
import { mainMerged, pushed, recordedReleaseBase } from "#test/mainAdvanced.ts";
import { applied, changed, changeset, onMain, pending } from "#test/traits.ts";
import { workspace } from "#test/workspace.ts";

const forCore = asks("core-fix", { [CORE]: "patch" }, "### Fixed\n\n- A later core fix.\n");
const forDev = asks("dev-fix", { "@test/dev": "patch" }, "### Fixed\n\n- A later dev fix.\n");
const forDevToo = asks("dev-change", { "@test/dev": "patch" }, "### Changed\n\n- A later dev change.\n");
const SHIPPED =
	"refused: Release ships packages named by changesets it leaves pending: core-fix.md.\nLet the release PR regenerate before merging or publishing.";

function leftOut(file: string) {
	return `refused: Release leaves pending changesets outside its notes: ${file}.`;
}

workspace.it(
	"a frozen release leaves pending what main gained later for a package it does not release, in the merge queue and after its squash merge",
	[pending, onMain, recordedReleaseBase, applied, mainMerged("a fix of @test/dev", [forDev])],
	function* ({ changesets, check, checkWith, squashMerges, versions }) {
		yield* outcomes([
			["in the merge queue", () => check("main"), "valid"],
			[
				"with that changeset rewritten",
				() => checkWith(edited(forDev.file, "A later dev fix.", "Another text.")),
				expect.stringContaining(leftOut("dev-fix.md")),
			],
		]);

		yield* squashMerges();

		yield* outcomes([
			["after the squash merge", () => check("HEAD^"), "valid"],
			["changeset folder", changesets, ["dev-fix.md", "release-base"]],
			["versions", versions, expect.objectContaining({ [CORE]: "0.3.0", "@test/dev": "1.0.0" })],
		]);
	},
);

workspace.it(
	"a frozen release fails once main gained a changeset for a package it releases, since it would ship that change without its note",
	[pending, onMain, recordedReleaseBase, applied, mainMerged(`fixes of ${CORE} and @test/dev`, [forCore, forDev])],
	function* ({ check, squashMerges }) {
		expect(yield* check("main")).toBe(SHIPPED);

		yield* squashMerges();

		expect(yield* check("HEAD^")).toBe(SHIPPED);
	},
);

workspace.it(
	"one push that carries a frozen release between two later changesets leaves both pending",
	[pending, onMain, recordedReleaseBase, applied, pushed([forDev, "the release", forDevToo])],
	function* ({ changesets, check }) {
		yield* outcomes([
			["publishing check", () => check("main"), "valid"],
			["changeset folder", changesets, ["dev-change.md", "dev-fix.md", "release-base"]],
		]);
	},
);

workspace.it(
	"a release commit cannot bring a changeset that main never had",
	[pending, onMain, recordedReleaseBase, applied, changed(forDev), pushed(["the release"])],
	function* ({ check }) {
		expect(yield* check("main")).toStrictEqual(expect.stringContaining(leftOut("dev-fix.md")));
	},
);

workspace.it(
	"a frozen release cannot hold back a changeset that was pending when it was made",
	[
		pending,
		changeset("held-back", { "@test/dev": "patch" }, "### Fixed\n\n- Held back.\n"),
		onMain,
		recordedReleaseBase,
		applied,
		changed(asks("held-back", { "@test/dev": "patch" }, "### Fixed\n\n- Held back.\n")),
		changed(edited("packages/dev/package.json", "1.0.1", "1.0.0")),
		changed(edited("packages/dev/CHANGELOG.md", "## 1.0.1 - 2026-06-15\n\n### Fixed\n\n- Held back.\n\n", "")),
	],
	function* ({ check }) {
		expect(yield* check()).toStrictEqual(expect.stringContaining(leftOut("held-back.md")));
	},
);

workspace.it(
	"without a recorded base, a release refuses every changeset main gained later and names the commits that brought them",
	[pending, onMain, applied, mainMerged(`fixes of ${CORE} and @test/dev`, [forCore, forDev])],
	function* ({ check }) {
		expect(yield* check("main")).toMatch(
			/^refused: Release leaves pending changesets outside its notes: core-fix\.md, dev-fix\.md\.\nCommits:\n[a-f\d]+ dev-fix\.md asks .*\n[a-f\d]+ core-fix\.md asks .*\nLet the release PR regenerate before merging or publishing\.$/u,
		);
	},
);

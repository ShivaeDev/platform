import { expect } from "@effect/vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { asks } from "#test/edits.ts";
import { CORE } from "#test/fixture.ts";
import { mainMerged } from "#test/mainMerged.ts";
import { applied, onMain, pending } from "#test/traits.ts";
import { workspace } from "#test/workspace.ts";

const forCore = asks("core-fix", { [CORE]: "patch" }, "### Fixed\n\n- A later core fix.\n");
const forDev = asks("dev-fix", { "@test/dev": "patch" }, "### Fixed\n\n- A later dev fix.\n");
const SHIPPED =
	"refused: Release ships packages named by changesets it leaves pending: core-fix.md.\nMake the release again before merging or publishing.";

workspace.it(
	"a release leaves pending what main gained later for a package it does not release, in the merge queue and after its squash merge",
	[pending, onMain, applied, mainMerged("a fix of @test/dev", [forDev])],
	function* ({ changesets, check, squashMerges, versions }) {
		expect(yield* check("main")).toBe("valid");

		yield* squashMerges();

		yield* outcomes([
			["after the squash merge", () => check("HEAD^"), "valid"],
			["changeset folder", changesets, ["dev-fix.md"]],
			["versions", versions, expect.objectContaining({ [CORE]: "0.3.0", "@test/dev": "1.0.0" })],
		]);
	},
);

workspace.it(
	"a release fails once main gained a changeset for a package it releases, since it would ship that change without its note",
	[pending, onMain, applied, mainMerged(`fixes of ${CORE} and @test/dev`, [forCore, forDev])],
	function* ({ check, squashMerges }) {
		expect(yield* check("main")).toBe(SHIPPED);

		yield* squashMerges();

		expect(yield* check("HEAD^")).toBe(SHIPPED);
	},
);

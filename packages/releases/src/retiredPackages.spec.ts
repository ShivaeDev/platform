import { expect } from "@effect/vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { asks, edited } from "#test/edits.ts";
import { CORE, RELEASED_HISTORY } from "#test/fixture.ts";
import { changed, changeset, deleted, moved, onMain, renamed } from "#test/traits.ts";
import { workspace } from "#test/workspace.ts";

const UNDECLARED =
	"refused: @test/dev: declare its rename or removal in .changeset/<name>.md with a ### Breaking entry naming @test/dev. For a rename, name the new package and its bump in frontmatter; for a removal, name a remaining package and its bump. Keep released changelog history unchanged.";
const coreRetired = changeset("retire", { "@test/api": "minor" }, `### Breaking\n\n- Remove \`${CORE}\`; use \`@test/api\` directly.\n`);

workspace.it(
	"check refuses a package that disappears until a Breaking entry names it",
	[deleted("packages/dev/package.json")],
	function* ({ check, checkWith }) {
		yield* outcomes([
			["no changeset", check, UNDECLARED],
			["a Changed entry", () => checkWith(asks("retire", { [CORE]: "minor" }, "### Changed\n\n- Remove `@test/dev`.\n")), UNDECLARED],
			[
				"a Breaking entry for a package with a longer name",
				() => checkWith(asks("retire", { [CORE]: "minor" }, "### Breaking\n\n- Remove `@test/dev-tools`.\n")),
				UNDECLARED,
			],
			[
				"a Breaking entry that names it",
				() => checkWith(asks("retire", { [CORE]: "minor" }, "### Breaking\n\n- Remove `@test/dev`; nothing replaces it.\n")),
				"valid",
			],
		]);
	},
);

workspace.it(
	"a declared removal passes, with the release that consumes it, though private and development-only dependents still name the package",
	[coreRetired, onMain, deleted("packages/core/package.json"), changed(edited("packages/api/package.json", `"${CORE}": "workspace:*"`, ""))],
	function* ({ apply, check, versions }) {
		expect(yield* check()).toBe("valid");

		yield* apply();

		yield* outcomes([
			["after the release", check, "valid"],
			[
				"versions",
				versions,
				{ "@test/api": "0.6.0", "@test/dev": "1.0.0", "@test/optional": "1.0.1", "@test/peer": "1.0.1", "@test/private": "1.0.0" },
			],
		]);
	},
);

workspace.it(
	"plan, apply and check refuse a removal while a published package still depends on it",
	[changeset("retire", { [CORE]: "minor" }, "### Breaking\n\n- Remove `@test/api`.\n"), deleted("packages/api/package.json")],
	function* ({ apply, check, plan }) {
		const refusal =
			"refused: @test/peer depends on removed package @test/api; remove or replace this published dependency before planning a release.";
		yield* outcomes([
			["plan", plan, refusal],
			["apply", apply, refusal],
			["check", check, refusal],
		]);
	},
);

const RENAMED = "@test/renamed";

for (const { folder, notes, place, renaming } of [
	{
		folder: "packages/core",
		notes: `### Breaking\n\n- Import \`${RENAMED}\` instead of \`${CORE}\`.\n`,
		place: "in its folder",
		renaming: [renamed(CORE, RENAMED)],
	},
	{
		folder: "packages/renamed",
		notes: `### Breaking\n\n- Rename \`${CORE}\` to \`${RENAMED}\`; use the new package name.\n`,
		place: "and moved",
		renaming: [renamed(CORE, RENAMED), moved(RENAMED, "packages/renamed")],
	},
]) {
	workspace.it(
		`a package renamed ${place} keeps its version line and its history through its next release`,
		[changeset("rename", { [RENAMED]: "minor" }, notes), onMain, ...renaming],
		function* ({ apply, changelog, check, checkWith, today, versions }) {
			const rewritten = edited(`${folder}/CHANGELOG.md`, "Released history.", "Edited history.");
			yield* outcomes([
				["before the release", check, "valid"],
				[
					"rewritten history",
					() => checkWith(rewritten),
					`refused: ${RENAMED}: CHANGELOG.md changes require a version bump; add .changeset/<name>.md and run releases apply.`,
				],
			]);

			yield* apply();

			yield* outcomes([
				["after the release", check, "valid"],
				["version", Object.entries(yield* versions()).find(([name]) => name === RENAMED), [RENAMED, "0.3.0"]],
				["changelog", () => changelog(RENAMED), `# Changelog\n\n## 0.3.0 - ${yield* today()}\n\n${notes}\n${RELEASED_HISTORY}`],
				[
					"rewritten history after the release",
					() => checkWith(rewritten),
					`refused: ${RENAMED}: release notes differ from releases apply; restore released history and rerun releases apply from unchanged inputs.`,
				],
			]);
		},
	);
}

workspace.it(
	"check refuses a rename whose changeset does not ask for a release under the new name",
	[renamed("@test/dev", RENAMED)],
	function* ({ checkWith }) {
		const entry = `### Breaking\n\n- Rename \`@test/dev\` to \`${RENAMED}\`; use the new package name.\n`;
		yield* outcomes([
			[
				"a changeset for another package",
				() => checkWith(asks("rename", { [CORE]: "minor" }, entry)),
				"refused: @test/dev: declare its rename or removal in .changeset/<name>.md with a ### Breaking entry naming @test/dev. For a rename, name the new package and its bump in frontmatter; for a removal, name a remaining package and its bump. Keep released changelog history unchanged.",
			],
			["a changeset for the new name", () => checkWith(asks("rename", { [RENAMED]: "minor" }, entry)), "valid"],
		]);
	},
);

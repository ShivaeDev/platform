import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { asks, edited, written } from "#test/edits.ts";
import { CORE, manifestText } from "#test/fixture.ts";
import { guideExamples } from "#test/guideExamples.ts";
import { changeset, pending, starting } from "#test/traits.ts";
import { workspace } from "#test/workspace.ts";

const SHELL = "@test/shell";
const FIX = "### Fixed\n\n- A fix.\n";

workspace.it(
	"plan releases the highest bump asked for each package, patches its published dependents transitively and writes nothing",
	[
		changeset(
			"a",
			{ [CORE]: "minor", "@test/api": "patch", "@test/dev": "major" },
			"### Fixed\n\n- `@test/core`: Fix core.\n- `@test/api`: Fix the API.\n- `@test/dev`: Fix the tools.\n",
		),
		changeset("b", { [CORE]: "patch", "@test/api": "minor" }, "### Fixed\n\n- `@test/core`: Fix core again.\n- `@test/api`: Fix the API again.\n"),
	],
	function* ({ plan, workspaceFiles }) {
		const files = yield* workspaceFiles();

		yield* outcomes([
			[
				"plan",
				plan,
				[
					"@test/api: 0.5.0 -> 0.6.0 (minor)",
					`${CORE}: 0.2.3 -> 0.3.0 (minor)`,
					"@test/dev: 1.0.0 -> 2.0.0 (major)",
					"@test/optional: 1.0.0 -> 1.0.1 (patch)",
					"@test/peer: 1.0.0 -> 1.0.1 (patch)",
				],
			],
			["workspace files", workspaceFiles, files],
		]);
	},
);

workspace.it(
	"a dependency shell, which exports only ./package.json, gets a minor and repeats the Breaking bullets of what it depends on",
	[
		starting(
			written(
				"packages/shell/package.json",
				manifestText({
					dependencies: { "@test/api": "workspace:*", [CORE]: "workspace:*" },
					exports: { "./package.json": "./package.json" },
					name: SHELL,
					version: "0.4.0",
				}),
			),
		),
		pending,
	],
	function* ({ apply, changelog, edits, plan, today }) {
		const added = yield* plan();
		yield* edits(
			asks(
				"breaking",
				{ [CORE]: "minor", "@test/api": "minor" },
				"### Breaking\n\n- `@test/core`: Rename `start` to `run`.\n  Call `run()` where you called `start()`.\n- `@test/api`: Remove `legacyRoute`; use `route`.\n",
			),
		);
		const broken = yield* plan();
		yield* apply();

		const day = yield* today();
		yield* outcomes([
			["the shell when its dependencies only add", added.at(-1), `${SHELL}: 0.4.0 -> 0.4.1 (patch)`],
			["the shell when they break", broken.at(-1), `${SHELL}: 0.4.0 -> 0.5.0 (minor)`],
			["a library that depends on what breaks", broken[3], "@test/peer: 1.0.0 -> 1.0.1 (patch)"],
			[
				"the shell's changelog",
				() => changelog(SHELL),
				`# Changelog\n\n## 0.5.0 - ${day}\n\n### Changed\n\n- Update \`@test/api\` from 0.5.0 to 0.6.0.\n- Update \`${CORE}\` from 0.2.3 to 0.3.0.\n\n### Breaking\n\n- \`${CORE}\`: Rename \`start\` to \`run\`.\n  Call \`run()\` where you called \`start()\`.\n- \`@test/api\`: Remove \`legacyRoute\`; use \`route\`.\n`,
			],
		]);
	},
);

workspace.it(
	"check refuses a changeset the workspace cannot release, and names its file and the repair",
	[pending],
	function* ({ check, checkWith }) {
		yield* outcomes([
			[
				"an unknown package",
				() => checkWith(asks("typo", { "@test/missing": "patch" }, FIX)),
				"refused: typo.md: unknown package @test/missing; fix the name or move the package under packages/ or examples/.",
			],
			[
				"a private package",
				() => checkWith(asks("private", { "@test/private": "patch" }, FIX)),
				"refused: private.md: @test/private is private; remove it from release frontmatter.",
			],
			[
				"a major before 1.0",
				() => checkWith(asks("major", { [CORE]: "major" }, FIX)),
				`refused: major.md: ${CORE} has a major bump but is a 0.x package; use minor for breaking changes before 1.0.`,
			],
			[
				"a patch that adds, though feature.md asks for minor",
				() => checkWith(asks("small", { [CORE]: "patch" })),
				`refused: small.md: ${CORE} has a patch bump but its sections require at least minor; use minor for Added or Breaking before 1.0.`,
			],
			[
				"a patch that breaks, next to a package that asks for minor",
				() => checkWith(asks("shared", { [CORE]: "minor", "@test/api": "patch" }, "### Breaking\n\n- `@test/api`: Remove the old route.\n")),
				"refused: shared.md: @test/api has a patch bump but its sections require at least minor; use minor for Added or Breaking before 1.0.",
			],
			[
				"a prerelease version",
				() => checkWith(edited("packages/core/package.json", "0.2.3", "0.3.0-beta.1")),
				`refused: ${CORE}: use a stable major.minor.patch version before planning a release; found 0.3.0-beta.1.`,
			],
			[
				"no frontmatter",
				() => checkWith({ change: () => FIX, description: "plain.md has no frontmatter", file: ".changeset/plain.md" }),
				"refused: plain.md: add YAML frontmatter between --- lines, mapping package names to patch, minor or major.",
			],
			["none of them", check, "valid"],
		]);
	},
);

workspace.it("check accepts every changeset example of the release guide and the README", [guideExamples], function* ({ changesets, check }) {
	yield* outcomes([
		["examples", changesets, ["README-1.md", "README-2.md", "releases-1.md", "releases-2.md", "releases-3.md"]],
		["check", check, "valid"],
	]);
});

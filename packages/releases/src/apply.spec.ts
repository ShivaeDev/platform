import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { edited, written } from "#test/edits.ts";
import { CORE, HISTORY, RELEASED_HISTORY } from "#test/fixture.ts";
import { changeset, newPackage, onMain, pending, starting } from "#test/traits.ts";
import { workspace } from "#test/workspace.ts";

const MIGRATION = "- Replace `old` with `current`.\n\n  \n  Pass the service explicitly.";

workspace.it(
	"apply collects each package's own notes above its history, raises versions and ranges, and consumes the changesets it released",
	[
		pending,
		changeset("a-first", { [CORE]: "minor" }, "### Breaking\n\n- Breaking behavior.\n\n### Added\n\n- First alphabetically.\n"),
		changeset(
			"z-last",
			{ [CORE]: "patch", "@test/api": "patch" },
			"### Fixed\n\n- `@test/core`: Fix core behavior.\n- `@test/api`: Fix API behavior.\n  Keep its continuation.\n\n### Changed\n\n- `@test/core`: Change core behavior.\n",
		),
		starting(written(".changeset/README.md", "# Author release notes here\n")),
		onMain,
	],
	function* ({ apply, changelog, changesets, check, plan, ranges, today, versions }) {
		yield* apply();

		const day = yield* today();
		yield* outcomes([
			[
				"versions",
				versions,
				{ "@test/api": "0.5.1", [CORE]: "0.3.0", "@test/dev": "1.0.0", "@test/optional": "1.0.1", "@test/peer": "1.0.1", "@test/private": "1.0.0" },
			],
			[
				`${CORE}'s changelog`,
				() => changelog(CORE),
				`# Changelog\n\n## 0.3.0 - ${day}\n\n### Added\n\n- First alphabetically.\n- A new feature.\n\n### Changed\n\n- Change core behavior.\n\n### Fixed\n\n- Fix core behavior.\n\n### Breaking\n\n- Breaking behavior.\n\n${RELEASED_HISTORY}`,
			],
			[
				"@test/api's changelog, which has notes of its own",
				() => changelog("@test/api"),
				`# Changelog\n\n## 0.5.1 - ${day}\n\n### Fixed\n\n- Fix API behavior.\n  Keep its continuation.\n\n${RELEASED_HISTORY}`,
			],
			[
				"@test/peer's changelog, which has none",
				() => changelog("@test/peer"),
				`# Changelog\n\n## 1.0.1 - ${day}\n\n### Changed\n\n- Update \`@test/api\` from 0.5.0 to 0.5.1.\n\n${RELEASED_HISTORY}`,
			],
			["@test/private's changelog", () => changelog("@test/private"), HISTORY],
			["the range that follows the workspace", () => ranges("@test/api"), { [CORE]: "workspace:*" }],
			["the range that names a version", () => ranges("@test/optional"), { "@test/peer": "workspace:1.0.1" }],
			["the caret range", () => ranges("@test/peer"), { "@test/api": "^0.5.1" }],
			["changeset folder", changesets, ["README.md"]],
			["check", check, "valid"],
			["what is left to release", plan, ["No pending releases."]],
		]);
	},
);

workspace.it(
	"apply gives a new package its first release and its first changelog",
	[changeset("first", { "@test/new": "minor" }), onMain, newPackage("@test/new")],
	function* ({ apply, changelog, check, today }) {
		yield* apply();

		yield* outcomes([
			["changelog", () => changelog("@test/new"), `# Changelog\n\n## 0.1.0 - ${yield* today()}\n\n### Added\n\n- A new feature.\n`],
			["check", check, "valid"],
		]);
	},
);

workspace.it("apply refuses what it cannot collect and writes nothing", [pending], function* ({ applyWith, workspaceFiles }) {
	const files = yield* workspaceFiles();

	yield* outcomes([
		[
			"an open range",
			() => applyWith(edited("packages/peer/package.json", "^0.5.0", ">=0.5.0 <1")),
			"refused: @test/peer: replace @test/api's >=0.5.0 <1 range with an exact version, ^version, ~version or workspace:* before applying a release.",
		],
		[
			"an Unreleased section",
			() => applyWith(edited("packages/core/CHANGELOG.md", "# Changelog\n", "# Changelog\n\n## Unreleased\n\n### Added\n\n- A pending entry.\n")),
			`refused: ${CORE}: use a '# Changelog' title and move Unreleased notes into .changeset/*.md.`,
		],
		[
			"notes for the version it would release",
			() =>
				applyWith(edited("packages/core/CHANGELOG.md", "# Changelog\n", "# Changelog\n\n## 0.3.0 - 2026-02-01\n\n### Added\n\n- Earlier notes.\n")),
			`refused: ${CORE}: version 0.3.0 already has notes; restore the package version and rerun releases apply.`,
		],
		[
			"a config whose hooks would not run, because it has no default export",
			() => applyWith(written(".changeset/changesets.config.ts", "export const config = { hooks: [] };\n")),
			"refused: .changeset/changesets.config.ts: export a config object with defineConfig.",
		],
		["workspace files", workspaceFiles, files],
	]);
});

workspace.it(
	"apply prints one migration checklist: each package's Breaking entries with their paragraphs, then the quality rules",
	[
		changeset("a-core", { [CORE]: "minor" }, `### Breaking\n\n${MIGRATION}\n\n- Remove the old import.\n\n### Changed\n\n- Keep the defaults.\n`),
		changeset(
			"b-shared",
			{ [CORE]: "minor", "@test/api": "minor" },
			"### Breaking\n\n- `@test/core`: Replace `run` with `execute`.\n- `@test/api`: Replace `open` with `start`.\n\n### Quality rules\n\n- `@test/api`: `imports/aliased`: fix cross-folder imports with aliases.\n",
		),
	],
	function* ({ apply, changelog, today }) {
		const printed = yield* apply();

		yield* outcomes([
			[
				"checklist",
				printed,
				[
					"## Migration checklist",
					"",
					"### @test/api",
					"",
					"- Replace `open` with `start`.",
					"",
					`### ${CORE}`,
					"",
					...MIGRATION.split("\n"),
					"- Remove the old import.",
					"- Replace `run` with `execute`.",
					"",
					"### Quality rules",
					"",
					"- `imports/aliased`: fix cross-folder imports with aliases.",
					"@test/api: 0.5.0 -> 0.6.0 (minor)",
					`${CORE}: 0.2.3 -> 0.3.0 (minor)`,
					"@test/optional: 1.0.0 -> 1.0.1 (patch)",
					"@test/peer: 1.0.0 -> 1.0.1 (patch)",
				],
			],
			[
				`${CORE}'s changelog`,
				() => changelog(CORE),
				`# Changelog\n\n## 0.3.0 - ${yield* today()}\n\n### Changed\n\n- Keep the defaults.\n\n### Breaking\n\n${MIGRATION}\n- Remove the old import.\n- Replace \`run\` with \`execute\`.\n\n${RELEASED_HISTORY}`,
			],
		]);
	},
);

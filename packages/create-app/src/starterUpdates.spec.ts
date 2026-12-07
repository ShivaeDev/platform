import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { updates } from "#test/updates.ts";
import { AS_RELEASED, appCommits, createdWith010, published010, starterAt010, starterAt020 } from "#test/updateTraits.ts";

const APPLIED =
	"Running pnpm install --no-frozen-lockfile...\nRunning pnpm run typecheck...\nApplied create-app 0.2.0. Install and typecheck passed. Review the changes and commit when ready.";
const shipsUpgrade = starterAt010("ships upgrade.txt reading original", { "upgrade.txt": "original\n" });
const changesUpgrade = starterAt020("rewrites upgrade.txt as starter content", { "upgrade.txt": "starter content\n" });

updates.it(
	"update records 0.2.0 in .create-app.json and says it applied the release",
	[createdWith010(), published010, starterAt020("is unchanged")],
	function* ({ answer, generationRecord, update }) {
		expect(yield* generationRecord()).toStrictEqual({ name: "my-app", version: "0.1.0" });

		yield* update();

		yield* outcomes([
			[".create-app.json", () => generationRecord(), { name: "my-app", version: "0.2.0" }],
			["answer", () => answer(), APPLIED],
		]);
	},
);

updates.it(
	"update leaves the applied release uncommitted for review",
	[shipsUpgrade, createdWith010(), published010, changesUpgrade],
	function* ({ commits, uncommittedChanges, update }) {
		expect(yield* uncommittedChanges()).toStrictEqual([]);

		yield* update();

		yield* outcomes([
			["commits", () => commits(), ["Create App <create-app@localhost>: Initialize a generated app"]],
			["uncommitted changes", () => uncommittedChanges(), expect.arrayContaining([" M .create-app.json", "M  upgrade.txt"])],
		]);
	},
);

updates.it(
	"update lists overlapping edits as conflict markers, records 0.2.0 and runs typecheck with a nonzero exit",
	[
		shipsUpgrade,
		createdWith010(),
		published010,
		appCommits("rewrites upgrade.txt as app content", { "upgrade.txt": "app content\n" }),
		changesUpgrade,
	],
	function* ({ answer, conflictedFiles, exitCode, file, generationRecord, printedMentions, update }) {
		yield* update();

		yield* outcomes([
			[".create-app.json", () => generationRecord(), { name: "my-app", version: "0.2.0" }],
			[
				"answer",
				() => answer(),
				"create-app: Recorded create-app 0.2.0. Finish the update before committing:\nFiles with conflict markers:\nupgrade.txt\n\nUnresolved Git conflicts:\nupgrade.txt",
			],
			["conflicted files", () => conflictedFiles(), ["upgrade.txt"]],
			["exit code", () => exitCode(), 1],
			["typecheck ran", () => printedMentions("Running pnpm run typecheck..."), true],
			["upgrade.txt", () => file("upgrade.txt"), "<<<<<<< ours\napp content\n=======\nstarter content\n>>>>>>> theirs\n"],
		]);
	},
);

updates.it(
	"update keeps a file my-app deleted out of the release that changes it",
	[shipsUpgrade, createdWith010(), published010, appCommits("deletes upgrade.txt", { "upgrade.txt": null }), changesUpgrade],
	function* ({ answer, gitState, uncommittedChanges, update }) {
		yield* update();

		yield* outcomes([
			["answer", () => answer(), APPLIED],
			["uncommitted changes", () => uncommittedChanges(), expect.arrayContaining([" M .create-app.json"])],
			["upgrade.txt", () => gitState("upgrade.txt"), "missing"],
		]);
	},
);

updates.it(
	"update brings a minimal app the 0.2.0 foundation file but none of the notes example, and keeps it recorded as minimal",
	[
		createdWith010("--minimal"),
		published010,
		starterAt020("adds foundation.txt and src/modules/notes/new-example.ts", {
			"foundation.txt": "new foundation\n",
			"src/modules/notes/new-example.ts": "export const example = true;\n",
		}),
	],
	function* ({ dependsOn, exists, file, fileMentions, generationRecord, update }) {
		yield* update();

		yield* outcomes([
			[".create-app.json", () => generationRecord(), { minimal: true, name: "my-app", version: "0.2.0" }],
			["depends on @tanstack/react-table", () => dependsOn("@tanstack/react-table"), false],
			["foundation.txt", () => file("foundation.txt"), "new foundation\n"],
			["src/modules/notes", () => exists("src/modules/notes"), false],
			["src/server/modules.ts names notesRegistration", () => fileMentions("src/server/modules.ts", "notesRegistration"), false],
		]);
	},
);

updates.it(
	"update moves an app that listed @shivaedev/sql directly onto platform: it drops the dependency and hoists the pieces",
	[
		starterAt010("lists @shivaedev/sql directly and hoists nothing", {
			"package.json": (manifest) => manifest.replace('"dependencies": {', '"dependencies": {\n\t\t"@shivaedev/sql": "workspace:*",'),
			"pnpm-workspace.copy.yaml": (workspace) => workspace.replace(/\n#[^\n]*\npublicHoistPattern:[^\n]*\n/u, "\n"),
		}),
		createdWith010(),
		published010,
		starterAt020("depends on platform alone and hoists its pieces", { "package.json": AS_RELEASED, "pnpm-workspace.copy.yaml": AS_RELEASED }),
	],
	function* ({ dependsOn, fileMentions, update }) {
		yield* outcomes([
			["depends on @shivaedev/sql", () => dependsOn("@shivaedev/sql"), true],
			["pnpm-workspace.yaml hoists", () => fileMentions("pnpm-workspace.yaml", "publicHoistPattern"), false],
		]);

		yield* update();

		yield* outcomes([
			["depends on @shivaedev/sql", () => dependsOn("@shivaedev/sql"), false],
			["pnpm-workspace.yaml hoists", () => fileMentions("pnpm-workspace.yaml", "publicHoistPattern"), true],
		]);
	},
);

const HAND_WRITTEN_LIST = `import type { Layer } from "effect";
import { appModules } from "@shivaedev/server/appModules.ts";
import { notesRegistration } from "#modules/notes/server/registration.ts";
import { serverRegistration } from "#server/registration.ts";

const modules = [notesRegistration] as const;

export function serverModules<R = never, E = never, TRequirements = never>(replacements: Layer.Layer<R, E, TRequirements>) {
	return appModules([serverRegistration(modules), ...modules], { replacements });
}
`;
const listsByHand = starterAt010("lists its server modules by hand in src/server/modules.ts", { "src/server/modules.ts": HAND_WRITTEN_LIST });
const composesTheGeneratedList = starterAt020("composes the generated server module list in src/server/modules.ts", {
	"src/server/modules.ts": AS_RELEASED,
});

for (const flags of [[], ["--minimal"]] as const) {
	updates.it(
		`update moves ${flags.length === 0 ? "an app" : "a minimal app"} whose hand-written server module list it never changed onto the fixed composition of the generated list`,
		[listsByHand, createdWith010(...flags), published010, composesTheGeneratedList],
		function* ({ answer, file, starterFile, update }) {
			yield* update();

			yield* outcomes([
				["answer", () => answer(), APPLIED],
				["src/server/modules.ts", () => file("src/server/modules.ts"), yield* starterFile("src/server/modules.ts")],
			]);
		},
	);
}

updates.it(
	"update leaves conflict markers in src/server/modules.ts when my-app's hand-written list names a module it added",
	[
		listsByHand,
		createdWith010(),
		published010,
		appCommits("registers a bookmarks module in its list", {
			"src/server/modules.ts": (list) =>
				list
					.replace(
						"import { notesRegistration }",
						'import { bookmarksRegistration } from "#modules/bookmarks/server/registration.ts";\nimport { notesRegistration }',
					)
					.replace("[notesRegistration]", "[bookmarksRegistration, notesRegistration]"),
		}),
		composesTheGeneratedList,
	],
	function* ({ answer, conflictedFiles, fileMentions, update }) {
		yield* update();

		yield* outcomes([
			["answer", () => answer(), expect.stringContaining("Files with conflict markers:\nsrc/server/modules.ts")],
			["conflicted files", () => conflictedFiles(), ["src/server/modules.ts"]],
			["the generated list's import", () => fileMentions("src/server/modules.ts", 'import { modules } from "#generated/server/modules.ts";'), true],
		]);
	},
);

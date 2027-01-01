import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { enclosingRepository } from "#test/enclosingRepository.ts";
import { updates } from "#test/updates.ts";
import {
	appCommits,
	appEditsWithoutCommitting,
	createdWith010,
	published010,
	starterAt010,
	starterAt020,
	trustDowngrade,
} from "#test/updateTraits.ts";

const UNRESOLVED = "<<<<<<< app\nours\n=======\ntheirs\n>>>>>>> starter\n";

updates.it(
	"an update inside another repository applies what is clean, leaves away what my-app deleted, also the notes example, names every file that still needs a decision, records the release and does not touch the files beside my-app",
	[
		starterAt010("ships six files and the notes example", {
			"both edit.txt": "original\n",
			"customized.txt": "original\n",
			"deleted by app.txt": "original\n",
			"merged.txt": "first\n\n\n\nlast\n",
			"removed.txt": "original\n",
			"rewritten.txt": "original\n",
			"src/modules/notes/example.ts": "export const example = 1;\n",
		}),
		createdWith010(),
		published010,
		appCommits("edits three files, deletes one and the notes example and still holds an old conflict", {
			"both edit.txt": "my-app's text\n",
			"customized.txt": "my-app's content\n",
			"deleted by app.txt": null,
			"merged.txt": "my-app's first\n\n\n\nlast\n",
			"old conflict.txt": UNRESOLVED,
			"src/modules/notes": null,
		}),
		enclosingRepository,
		starterAt020("adds one file, removes two, rewrites four and changes and adds a file of the notes example", {
			"added.txt": "[Placeholder] starter file\n",
			"both edit.txt": "starter text\n",
			"customized.txt": null,
			"deleted by app.txt": "starter text\n",
			"merged.txt": "first\n\n\n\nstarter's last\n",
			"removed.txt": null,
			"rewritten.txt": "starter text\n",
			"src/modules/notes/example.ts": "export const example = 2;\n",
			"src/modules/notes/new-example.ts": "export const example = true;\n",
		}),
	],
	function* ({ answer, changedFiles, generationRecord, siblings, update }) {
		const siblingsBefore = yield* siblings();

		yield* update();

		yield* outcomes([
			[
				"answer",
				() => answer(),
				`create-app: Recorded create-app 0.2.0. Finish the update before committing:
Files with conflict markers:
both edit.txt
old conflict.txt

The starter's placeholder texts changed here. Write your own, or keep what you had:
added.txt

Unresolved Git conflicts:
apps/my-app/both edit.txt
apps/my-app/customized.txt

Starter deletions conflict with app changes:
customized.txt
Keep a file with git add -- <path>, or accept its deletion with git rm -- <path>.`,
			],
			[
				"changed files",
				() => changedFiles(),
				{
					"added.txt": "added: [Placeholder] starter file\n",
					"both edit.txt": "conflict: <<<<<<< ours\nmy-app's text\n=======\nstarter text\n>>>>>>> theirs\n",
					"customized.txt": "deleted by the starter: my-app's content\n",
					"merged.txt": "changed: my-app's first\n\n\n\nstarter's last\n",
					"removed.txt": "removed",
					"rewritten.txt": "changed: starter text\n",
				},
			],
			["generation record", () => generationRecord(), { name: "my-app", version: "0.2.0" }],
			["files beside my-app", () => siblings(), siblingsBefore],
		]);
	},
);

updates.it(
	"a clean update of a minimal app passes install and typecheck, brings the new release without the notes example, keeps the Quality debt my-app recorded and a migration that the starter has dropped, stays uncommitted for review and keeps the app minimal",
	[
		starterAt010("ships rewritten.txt, an empty Quality baseline and one more migration", {
			"quality-baseline.jsonl": "",
			"rewritten.txt": "original\n",
			"src/server/migrations/0006_dropped.ts": "export default 6;\n",
		}),
		createdWith010("--minimal"),
		published010,
		appCommits("records Quality debt", { "quality-baseline.jsonl": '{"path":"src/old.ts","rule":"structure/max-lines","count":1}\n' }),
		starterAt020(
			"rewrites one file, no longer ships the baseline and the migration and adds one file to the foundation and one to the notes example",
			{
				"foundation.txt": "starter file\n",
				"quality-baseline.jsonl": null,
				"rewritten.txt": "starter text\n",
				"src/modules/notes/new-example.ts": "export const example = true;\n",
				"src/server/migrations/0006_dropped.ts": null,
			},
		),
	],
	function* ({ answer, changedFiles, commits, exists, generationRecord, update }) {
		yield* update();

		yield* outcomes([
			[
				"answer",
				() => answer(),
				"Running pnpm install --no-frozen-lockfile...\nRunning pnpm skills:sync...\nRunning pnpm typecheck...\nRunning pnpm format...\nRunning pnpm lint...\nApplied create-app 0.2.0. Install, typecheck and lint passed. Run pnpm ready, and after a failed test only that file until it passes. Then review the changes and commit them.",
			],
			["changed files", () => changedFiles(), { "foundation.txt": "added: starter file\n", "rewritten.txt": "changed: starter text\n" }],
			["notes example", () => exists("src/modules/notes"), false],
			["commits", () => commits(), ["App <app@example.com>: records Quality debt", "Create App <create-app@localhost>: Initialize a generated app"]],
			["generation record", () => generationRecord(), { minimal: true, name: "my-app", version: "0.2.0" }],
		]);
	},
);

updates.it(
	"when a clean merge no longer compiles, the update says where, and records the release",
	[
		createdWith010(),
		published010,
		appCommits("uses the starter's address in its own URL", { "update-check.ts": (source) => `${source}\nexport const appUrl = address;\n` }),
		starterAt020("renames its address", { "update-check.ts": (source) => source.replace("address", "serverAddress") }),
	],
	function* ({ answer, generationRecord, update }) {
		yield* update();

		yield* outcomes([
			["type error", () => answer(), expect.stringContaining("TS2304: Cannot find name 'address'.\n  at update-check.ts:13\n")],
			["generation record", () => generationRecord(), { name: "my-app", version: "0.2.0" }],
		]);
	},
);

updates.it(
	"when pnpm refuses a package the update stops, says how to undo it and how to keep the trust policy, and git reset --hard leaves nothing of it",
	[createdWith010(), published010, starterAt020("adds one file", { "added.txt": "starter file\n" }), trustDowngrade],
	function* ({ answer, changedFiles, discard, update }) {
		yield* update();

		yield* outcomes([
			[
				"answer",
				() => answer(),
				`create-app: pnpm could not install the new packages, so nothing else was tried:
ERR_PNPM_TRUST_DOWNGRADE High-risk trust downgrade for "transitive-package@1.2.3"

Undo the update with git reset --hard. Then run pnpm update --depth Infinity, which replaces what the old lockfile pinned, and change a pin of your own to a trusted version, commit, and run the update again.`,
			],
		]);

		yield* discard();

		yield* outcomes([["what is left of it", () => changedFiles(), {}]]);
	},
);

updates.it(
	"an update refuses uncommitted edits and leaves them alone, and once they are committed refuses a release that changes nothing in my-app, and records neither",
	[
		starterAt010("ships upgrade.txt", { "upgrade.txt": "original\n" }),
		createdWith010(),
		published010,
		appEditsWithoutCommitting("already rewrites upgrade.txt as the next release does", { "upgrade.txt": "starter text\n" }),
		starterAt020("rewrites upgrade.txt", { "upgrade.txt": "starter text\n" }),
	],
	function* ({ changedFiles, commit, generationRecord, update }) {
		yield* outcomes([
			["uncommitted edits", () => update(), "create-app: Refusing to update a dirty working tree. Commit or stash your changes first."],
			["edits", () => changedFiles(), { "upgrade.txt": "changed: starter text\n" }],
			["generation record", () => generationRecord(), { name: "my-app", version: "0.1.0" }],
		]);

		yield* commit();

		yield* outcomes([
			["committed edits", () => update(), "create-app: The starter delta applied no changes. The generation record is unchanged."],
			["generation record", () => generationRecord(), { name: "my-app", version: "0.1.0" }],
		]);
	},
);

updates.it(
	"after a release, create-app resource leaves the new files to the release that made the app",
	[createdWith010(), published010, starterAt020("is unchanged", {})],
	function* ({ addResource, changedFiles }) {
		yield* outcomes([
			["answer", () => addResource("books"), "create-app 0.1.0 ran with resource books"],
			["files of the new release", () => changedFiles(), {}],
		]);
	},
);

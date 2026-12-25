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
	"an update inside another repository applies what is clean, leaves a file away that my-app deleted, names every file that still needs a decision, records the release and does not touch the files beside my-app",
	[
		starterAt010("ships six files", {
			"both edit.txt": "original\n",
			"customized.txt": "original\n",
			"deleted by app.txt": "original\n",
			"merged.txt": "first\n\n\n\nlast\n",
			"removed.txt": "original\n",
			"rewritten.txt": "original\n",
		}),
		createdWith010(),
		published010,
		appCommits("edits three files, deletes one and still holds an old conflict", {
			"both edit.txt": "my-app's text\n",
			"customized.txt": "my-app's content\n",
			"deleted by app.txt": null,
			"merged.txt": "my-app's first\n\n\n\nlast\n",
			"old conflict.txt": UNRESOLVED,
		}),
		enclosingRepository,
		starterAt020("adds one file, removes two and rewrites four", {
			"added.txt": "[Placeholder] starter file\n",
			"both edit.txt": "starter text\n",
			"customized.txt": null,
			"deleted by app.txt": "starter text\n",
			"merged.txt": "first\n\n\n\nstarter's last\n",
			"removed.txt": null,
			"rewritten.txt": "starter text\n",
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
	"a clean update of a minimal app passes install and typecheck, brings the new release without the notes example, keeps the Quality debt my-app recorded, stays uncommitted for review and keeps the app minimal",
	[
		starterAt010("ships rewritten.txt and an empty Quality baseline", { "quality-baseline.jsonl": "", "rewritten.txt": "original\n" }),
		createdWith010("--minimal"),
		published010,
		appCommits("records Quality debt", { "quality-baseline.jsonl": '{"path":"src/old.ts","rule":"structure/max-lines","count":1}\n' }),
		starterAt020("rewrites one file, no longer ships a baseline and adds one file to the foundation and one to the notes example", {
			"foundation.txt": "starter file\n",
			"quality-baseline.jsonl": null,
			"rewritten.txt": "starter text\n",
			"src/modules/notes/new-example.ts": "export const example = true;\n",
		}),
	],
	function* ({ answer, changedFiles, commits, exists, generationRecord, update }) {
		yield* update();

		yield* outcomes([
			[
				"answer",
				() => answer(),
				"Running pnpm install --no-frozen-lockfile...\nRunning pnpm run --if-present skills:sync...\nRunning pnpm run typecheck...\nApplied create-app 0.2.0. Install and typecheck passed. Review the changes and commit when ready.",
			],
			["changed files", () => changedFiles(), { "foundation.txt": "added: starter file\n", "rewritten.txt": "changed: starter text\n" }],
			["notes example", () => exists("src/modules/notes"), false],
			["commits", () => commits(), ["App <app@example.com>: records Quality debt", "Create App <create-app@localhost>: Initialize a generated app"]],
			["generation record", () => generationRecord(), { minimal: true, name: "my-app", version: "0.2.0" }],
		]);
	},
);

updates.it(
	"an update keeps a migration that the starter has dropped",
	[
		starterAt010("ships one more migration", { "src/server/migrations/0006_dropped.ts": "export default 6;\n" }),
		createdWith010(),
		published010,
		starterAt020("drops it and adds one file", { "added.txt": "starter file\n", "src/server/migrations/0006_dropped.ts": null }),
	],
	function* ({ answer, changedFiles, update }) {
		yield* update();

		yield* outcomes([
			["answer", () => answer(), expect.stringContaining("Applied create-app 0.2.0.")],
			["changed files", () => changedFiles(), { "added.txt": "added: starter file\n" }],
		]);
	},
);

updates.it(
	"an update does not bring the notes example back once my-app has removed it",
	[
		starterAt010("ships the notes example", { "src/modules/notes/example.ts": "export const example = 1;\n" }),
		createdWith010(),
		published010,
		appCommits("removes the notes example", { "src/modules/notes": null }),
		starterAt020("changes one file of the notes example, adds one to it and adds one to the foundation", {
			"foundation.txt": "starter file\n",
			"src/modules/notes/example.ts": "export const example = 2;\n",
			"src/modules/notes/new-example.ts": "export const example = true;\n",
		}),
	],
	function* ({ exists, file, update }) {
		yield* update();

		yield* outcomes([
			["foundation", () => file("foundation.txt"), "starter file\n"],
			["notes example", () => exists("src/modules/notes"), false],
		]);
	},
);

updates.it(
	"when a clean merge no longer compiles and pnpm refuses a package, the update reports both with the way to keep the trust policy, and records the release",
	[
		createdWith010(),
		published010,
		appCommits("uses the starter's address in its own URL", { "update-check.ts": (source) => `${source}\nexport const appUrl = address;\n` }),
		starterAt020("renames its address", { "update-check.ts": (source) => source.replace("address", "serverAddress") }),
		trustDowngrade,
	],
	function* ({ answer, generationRecord, update }) {
		yield* update();

		yield* outcomes([
			[
				"refused package",
				() => answer(),
				expect.stringContaining('ERR_PNPM_TRUST_DOWNGRADE High-risk trust downgrade for "transitive-package@1.2.3"'),
			],
			["trust-policy fix", () => answer(), expect.stringContaining("run pnpm update --depth Infinity, then pnpm run typecheck")],
			["failed typecheck", () => answer(), expect.stringContaining("pnpm run typecheck failed (exit ")],
			["compiler error", () => answer(), expect.stringContaining("Cannot find name 'address'.")],
			["generation record", () => generationRecord(), { name: "my-app", version: "0.2.0" }],
		]);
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

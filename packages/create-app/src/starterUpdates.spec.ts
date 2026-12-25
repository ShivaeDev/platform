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
	starterPins,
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
			"added.txt": "starter file\n",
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
					"added.txt": "added: starter file\n",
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

const AUTH_EMAIL_LIMITS = "src/server/migrations/0005_auth_email_limits.ts";

updates.it(
	"an update keeps the migrations that the starter has dropped, and writes out the statement that one of them imported",
	[
		starterAt010("ships two more migrations", {
			"src/server/migrations/0006_dropped.ts": "export default 6;\n",
			[AUTH_EMAIL_LIMITS]: 'import { postgresMigration } from "@shivaedev/rate-limit/postgresMigration.ts";\n\nexport default postgresMigration;\n',
		}),
		createdWith010(),
		published010,
		starterAt020("drops both", { "src/server/migrations/0006_dropped.ts": null, [AUTH_EMAIL_LIMITS]: null }),
	],
	function* ({ answer, changedFiles, update }) {
		yield* update();

		yield* outcomes([
			["answer", () => answer(), expect.stringContaining("Applied create-app 0.2.0.")],
			["changed files", () => changedFiles(), { [AUTH_EMAIL_LIMITS]: expect.stringContaining("create table rate_limit_windows (") }],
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

const PIECES = {
	"@shivaedev/deploy": "1.0.0",
	"@shivaedev/github": "1.0.0",
	"@shivaedev/platform": "1.0.0",
	"@shivaedev/webhooks": "1.0.0",
};

updates.it(
	"an update gives every framework piece my-app refers to the release's version, also one the starter starts to use, keeps a newer one, keeps the pieces my-app added itself, removes the framework pins nothing refers to and leaves no conflict beside a pin of an old release",
	[
		starterPins("previous", "1.0.0"),
		starterAt010("does not use heavy-lock yet and pins react-table at 9.0.0", {
			"package.json": (source) => source.replace(/\t\t"@shivaedev\/heavy-lock": .*\n/u, ""),
			"pnpm-workspace.copy.yaml": (source) => source.replace(/react-table": .*/u, 'react-table": 9.0.0'),
		}),
		createdWith010("--minimal"),
		published010,
		appCommits(
			"adds the github piece and one of its own, raises deploy past the next release and still pins react-table and webhooks, which nothing uses",
			{
				"package.json": (source) =>
					source.replace('"dependencies": {', '"dependencies": {\n"@shivaedev/github": "catalog:framework",\n"@acme/own": "catalog:framework",'),
				"pnpm-workspace.yaml": (source) =>
					source
						.replace('"@shivaedev/deploy": "1.0.0"', '"@shivaedev/deploy": 1.10.0')
						.replace(/"@base-ui\/react": .*\n/u, (pin) => `${pin}  "@tanstack/react-table": 9.0.0\n`)
						.concat('    # Issues live on GitHub.\n    "@shivaedev/github": 1.0.0\n    "@acme/own": 3.0.0\n    "@shivaedev/webhooks": 1.0.0\n'),
			},
		),
		starterPins("current", "1.9.0"),
		starterAt020("uses heavy-lock and has a newer Base UI", {
			"package.json": (source) => source.replace('"devDependencies": {', '"devDependencies": {\n"@shivaedev/heavy-lock": "workspace:*",'),
			"pnpm-workspace.copy.yaml": (source) => source.replace(/"@base-ui\/react": .*/u, '"@base-ui/react": 9.9.9'),
		}),
	],
	function* ({ answer, file, frameworkPins, unusedPins, update }) {
		const before = yield* frameworkPins();
		expect(before).toMatchObject({ ...PIECES, "@acme/own": "3.0.0", "@shivaedev/deploy": "1.10.0" });
		expect(before).not.toHaveProperty(["@shivaedev/heavy-lock"]);

		yield* update();

		const { "@shivaedev/webhooks": _unused, ...used } = before;
		yield* outcomes([
			["answer", () => answer(), expect.stringContaining("Applied create-app 0.2.0.")],
			[
				"framework pins",
				() => frameworkPins(),
				{
					...Object.fromEntries(Object.keys(used).map((name) => [name, "1.9.0"])),
					"@acme/own": "3.0.0",
					"@shivaedev/deploy": "1.10.0",
					"@shivaedev/heavy-lock": "1.9.0",
				},
			],
			["pins nothing refers to", () => unusedPins(), ["@tanstack/react-table"]],
			["my-app's comment", () => file("pnpm-workspace.yaml"), expect.stringContaining("    # Issues live on GitHub.\n")],
			["Base UI", () => file("pnpm-workspace.yaml"), expect.stringContaining('"@base-ui/react": 9.9.9')],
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

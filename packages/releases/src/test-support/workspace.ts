import { join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { NodeServices } from "@effect/platform-node";
import { Clock, DateTime, Effect, FileSystem, type PlatformError } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { applyRelease } from "#applyRelease.ts";
import { checkRepository } from "#check.ts";
import { collectMigrationNotes } from "#collectMigrationNotes.ts";
import type { GitError, ReleaseError } from "#error.ts";
import { planRelease, summarizePlan } from "#planner.ts";
import type { Edit } from "#test/edits.ts";
import { commit, git, makeFixture, write } from "#test/fixture.ts";
import { manifestOf, manifests, rangesOf } from "#test/manifests.ts";
import { loadConfig } from "#workspace.ts";

const cli = fileURLToPath(new URL("../cli.ts", import.meta.url));

function refusalOf(error: GitError | ReleaseError) {
	return Effect.succeed(`refused: ${error.message}`);
}

function answered<A, R>(command: Effect.Effect<A, GitError | PlatformError.PlatformError | ReleaseError, R>) {
	return command.pipe(Effect.catchTags({ GitError: refusalOf, ReleaseError: refusalOf }));
}

export const workspace = storyKit({
	clock: DateTime.makeUnsafe("2026-06-15T23:59:59.999Z"),
	create: makeFixture,
	layer: NodeServices.layer,
	name: "workspace release",
	stages: ["workspace", "pending", "main", "changed"],
	verbs: ({ root }, story) => {
		function plan() {
			return Effect.map(planRelease(root), (result) => summarizePlan(result).split("\n")).pipe(answered);
		}
		function apply() {
			return Effect.gen(function* () {
				story.tell("releases apply");
				const result = yield* applyRelease(root, yield* loadConfig(root));
				return [...(yield* collectMigrationNotes(result)).split("\n"), ...summarizePlan(result).split("\n")];
			}).pipe(answered);
		}
		function check(base?: string) {
			story.tell(`releases check${base === undefined ? "" : ` ${base}`}`);
			return checkRepository(root, base).pipe(Effect.as("valid"), answered);
		}
		const attempt = Effect.fn("ReleasesStory.attempt")(function* <A, E, R>(edit: Edit, command: Effect.Effect<A, E, R>) {
			const fs = yield* FileSystem.FileSystem;
			const file = join(root, edit.file);
			const before = (yield* fs.exists(file)) ? yield* fs.readFileString(file) : undefined;
			story.tell(`for one attempt, ${edit.description}`);
			yield* write(root, edit.file, edit.change(before));
			const answer = yield* command;
			yield* before === undefined ? fs.remove(file) : fs.writeFileString(file, before);
			return answer;
		});
		return {
			apply,
			applyWith: (edit: Edit) => attempt(edit, apply()),
			changelog: Effect.fn("ReleasesStory.changelog")(function* (name: string) {
				const { directory } = yield* manifestOf(root, name);
				return yield* (yield* FileSystem.FileSystem).readFileString(join(root, directory, "CHANGELOG.md"));
			}),
			changesets: Effect.fn("ReleasesStory.changesets")(function* () {
				return (yield* (yield* FileSystem.FileSystem).readDirectory(join(root, ".changeset"))).sort();
			}),
			check,
			checkWith: (edit: Edit) => attempt(edit, check()),
			drops: Effect.fn("ReleasesStory.drops")(function* (file: string) {
				story.tell(`${file} is deleted`);
				yield* (yield* FileSystem.FileSystem).remove(join(root, file));
			}),
			edits: (edit: Edit) => {
				story.tell(edit.description);
				return Effect.gen(function* () {
					const fs = yield* FileSystem.FileSystem;
					const file = join(root, edit.file);
					yield* write(root, edit.file, edit.change((yield* fs.exists(file)) ? yield* fs.readFileString(file) : undefined));
				});
			},
			plan,
			ranges: (name: string) => Effect.map(manifestOf(root, name), rangesOf),
			read: (file: string) => Effect.flatMap(FileSystem.FileSystem, (fs) => fs.readFileString(join(root, file))),
			squashMerges: Effect.fn("ReleasesStory.squashMerges")(function* () {
				story.tell("main squash-merges the release");
				yield* commit(root, "Prepare release branch");
				yield* git(root, ["switch", "main"]);
				yield* git(root, ["merge", "--squash", "feature"]);
				yield* git(root, ["commit", "-m", "Release approved versions"]);
			}),
			today: () => Effect.map(Clock.currentTimeMillis, (now) => new Date(now).toISOString().slice(0, 10)),
			types: (args: readonly string[]) => {
				story.tell(`releases ${args.join(" ")}`);
				return runCommand(process.execPath, ["--conditions=@shivaedev/source", cli, ...args], { cwd: root });
			},
			versions: () => Effect.map(manifests(root), (found) => Object.fromEntries(found.map(({ manifest }) => [manifest.name, manifest.version]))),
			workspaceFiles: Effect.fn("ReleasesStory.workspaceFiles")(function* () {
				return { diff: yield* git(root, ["diff", "HEAD"]), status: yield* git(root, ["status", "--porcelain", "--untracked-files=all"]) };
			}),
		};
	},
});

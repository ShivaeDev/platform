import process from "node:process";
import { fileURLToPath } from "node:url";
import { NodeServices } from "@effect/platform-node";
import { Console, Effect, FileSystem, Path } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { checkSkills } from "#checkSkills.ts";
import { AGENTS_SKILLS, CLAUDE_SKILLS } from "#layout.ts";
import { syncSkills } from "#syncSkills.ts";
import { type Fixture, makeFixture } from "#test/fixture.ts";

const CLI = fileURLToPath(new URL("../cli.ts", import.meta.url));

const printedOrFailed = Effect.fn("SkillsStory.printedOrFailed")(function* (
	repo: string,
	operation: Effect.Effect<void, { readonly message: string }, FileSystem.FileSystem | Path.Path>,
) {
	const console = yield* Console.Console;
	const printed: string[] = [];
	return yield* operation.pipe(
		Effect.provideService(Console.Console, { ...console, log: (line: string) => printed.push(line) }),
		Effect.match({
			onFailure: (error) => `failed: ${error.message.replaceAll(repo, "<repository>")}`,
			onSuccess: () => printed.join("\n"),
		}),
	);
});

const agentFolders = Effect.fn("SkillsStory.agentFolders")(function* (repo: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const found: Record<string, string> = {};
	const read = Effect.fn("SkillsStory.read")(function* (folder: string): Effect.fn.Return<void, unknown> {
		for (const name of yield* fs.readDirectory(path.join(repo, folder))) {
			const entry = `${folder}/${name}`;
			const { type } = yield* fs.lstat(path.join(repo, entry));
			if (type === "Directory") {
				yield* read(entry);
			} else if (type === "SymbolicLink") {
				found[entry] = `link to ${yield* fs.readLink(path.join(repo, entry))}`;
			} else if (!name.startsWith(".")) {
				found[entry] = yield* fs.readFileString(path.join(repo, entry));
			}
		}
	});
	for (const folder of [AGENTS_SKILLS, CLAUDE_SKILLS]) {
		if (yield* fs.exists(path.join(repo, folder))) {
			yield* read(folder);
		}
	}
	return found;
});

function verbs(engine: Fixture, tell: (line: string) => void) {
	const run = Effect.fn("SkillsStory.run")(function* (command: "check" | "sync") {
		tell(`somebody runs shivaedev-skills ${command} in the repository`);
		const { exitCode, stderr, stdout } = yield* runCommand(process.execPath, ["--conditions=@shivaedev/source", CLI, command], { cwd: engine.repo });
		return { exit: exitCode, stderr, stdout };
	});
	return {
		agentFolders: () => agentFolders(engine.repo),
		check: () => {
			tell("the repository checks its shared skills");
			return printedOrFailed(engine.repo, checkSkills(engine.repo, engine.installed));
		},
		installedVersion: () => engine.installed.version,
		remove: Effect.fn("SkillsStory.remove")(function* (...files: readonly string[]) {
			tell(`somebody deletes ${files.join(" and ")}`);
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			yield* Effect.forEach(files, (file) => fs.remove(path.join(engine.repo, file), { recursive: true }));
		}),
		run,
		sync: () => {
			tell("the repository syncs its selection");
			return printedOrFailed(engine.repo, syncSkills(engine.repo, engine.installed));
		},
	};
}

export const skills = storyKit({
	clock: "test",
	create: makeFixture,
	inspect: ({ installed, repo }) => ({ installed, repo }),
	layer: NodeServices.layer,
	name: "skills",
	stages: ["owned", "selected", "synced", "changed"],
	verbs: (engine, story) => verbs(engine, story.tell),
});

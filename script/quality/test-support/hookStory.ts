import { chmodSync, constants, existsSync, readFileSync, realpathSync, renameSync } from "node:fs";
import { join, resolve } from "node:path";
import { NodeServices } from "@effect/platform-node";
import { Effect } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { commandOutput, runCommand } from "@shivaedev/command/runCommand.ts";
import { runQualityWith } from "@shivaedev/quality/testing/adapters/cli.ts";
import { git as gitIn, isolatedEnvironment } from "@shivaedev/quality/testing/adapters/git.ts";
import { hookPath } from "@shivaedev/quality/testing/adapters/hookPath.ts";
import { checksLog, hookMode, hookRepository, logs, writes } from "@shivaedev/quality/testing/adapters/hookRepository.ts";
import { removeSeededTrees, seedTree } from "@shivaedev/quality/testing/adapters/tree.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

// Quality's hook names the files it checks on every run, so the commits' output shows each of its runs.
const QUALITY_RAN = /^quality: checking .* with Biome\.$/gmu;

export const CHECKED_NOTHING = "quality: checking the 0 staged files with Biome.";

export const hookStory = storyKit({
	*create() {
		yield* Effect.addFinalizer(() => Effect.sync(removeSeededTrees));
		const repository = yield* hookRepository({ folder: "app" });
		const global = join(seedTree([]), "global config");
		writes(global, "gitconfig", "");
		return { ...repository, global };
	},
	layer: NodeServices.layer,
	name: "quality hooks",
	stages: ["git"],
	verbs: (repository, story) => {
		const globalConfig = join(repository.global, "gitconfig");
		const env = { ...isolatedEnvironment(repository.root), "GIT_CONFIG_GLOBAL": globalConfig };
		function run(command: string, args: readonly string[], cwd = repository.root) {
			story.tell(`${command} ${args.join(" ")}`);
			return runCommand(command, args, { cwd, env }).pipe(Effect.timeout("30 seconds"), TestClock.withLive);
		}
		const commitOutputs: string[] = [];
		return {
			git: {
				commit: () =>
					run("git", ["commit", "--allow-empty", "-m", "Checked"]).pipe(
						Effect.tap((result) => Effect.sync(() => commitOutputs.push(`${result.stdout}\n${result.stderr}`))),
					),
				config: (...args: string[]) => run("git", ["config", ...args]),
				push: () => run("git", ["push", join(repository.global, "remote.git"), "HEAD:refs/heads/main"]),
				runHook: (name: string, args: readonly string[], input: string) => {
					writes(repository.global, "stdin", input);
					return run("git", ["hook", "run", `--to-stdin=${join(repository.global, "stdin")}`, name, "--", ...args]);
				},
			},
			hooks: {
				directory: () => join(hookPath(repository.root), ".."),
				path: () => hookPath(repository.root),
				permissions: () => {
					const mode = hookMode(repository);
					return {
						group: { execute: Boolean(mode & constants.S_IXGRP), read: Boolean(mode & constants.S_IRGRP), write: Boolean(mode & constants.S_IWGRP) },
						others: { execute: Boolean(mode & constants.S_IXOTH), read: Boolean(mode & constants.S_IROTH), write: Boolean(mode & constants.S_IWOTH) },
						owner: { execute: Boolean(mode & constants.S_IXUSR), read: Boolean(mode & constants.S_IRUSR), write: Boolean(mode & constants.S_IWUSR) },
					};
				},
				// The program runs in this process, as the package's own stories run it, because a spawned CLI loads all of Quality again for each command; the commit still runs the installed hook as its own process.
				run: (...args: string[]) => {
					story.tell(`quality hooks ${args.join(" ")}`);
					return runQualityWith(join(repository.root, repository.folder), { "GIT_CONFIG_GLOBAL": globalConfig }, "hooks", ...args);
				},
				writeGlobal: Effect.fn("HookStory.writeGlobal")(function* (name: string, script: string) {
					const path = (yield* run("git", ["config", "--global", "--type=path", "--get", "core.hooksPath"])).stdout.trim();
					writes(resolve(repository.root, path), name, script);
					chmodSync(resolve(repository.root, path, name), 0o755);
				}),
			},
			recorded: {
				globalConfig: () => readFileSync(globalConfig, "utf8"),
				globalLog: () => checksLog(repository.root),
				hookLog: (name: string) =>
					existsSync(join(repository.root, `${name}.log`)) ? readFileSync(join(repository.root, `${name}.log`), "utf8") : "",
				qualityChecks: () => [...commitOutputs.join("\n").matchAll(QUALITY_RAN)].map(([line]) => line),
			},
		};
	},
});

export function qualityFails() {
	return hookStory.trait("git", "the author stages app/src/full.ts, which Biome would format, so Quality's check fails", function* (repository) {
		writes(join(repository.root, repository.folder), "src/full.ts", "export function full(): number {\nreturn 1;\n}\n");
		yield* gitIn(repository.root, "add", "--", join(repository.folder, "src/full.ts"));
	});
}

export function includedGlobalConfig(kind: "include" | "includeIf") {
	return hookStory.trait("git", `the global hook configuration comes from ${kind}`, (repository) => {
		renameSync(join(repository.global, "gitconfig"), join(repository.global, "guard.gitconfig"));
		const section = kind === "include" ? "include" : `includeIf "gitdir:${realpathSync(repository.root)}/.git"`;
		writes(repository.global, "gitconfig", `[${section}]\n\tpath = guard.gitconfig\n`);
	});
}

export function globalHook(exit = 0, executable = true, path?: string) {
	return hookStory.trait("git", `a ${executable ? "executable" : "non-executable"} global hook exits ${exit}`, function* (repository) {
		const directory = path ?? join(repository.global, "hooks with spaces");
		writes(resolve(repository.root, directory), "pre-commit", `#!/bin/sh\n${logs("global")}\nexit ${exit}\n`);
		const file = resolve(repository.root, directory, "pre-commit");
		chmodSync(file, executable ? 0o755 : 0o644);
		yield* commandOutput("git", ["config", "--global", "core.hooksPath", directory], {
			cwd: repository.root,
			env: { ...isolatedEnvironment(repository.root), "GIT_CONFIG_GLOBAL": join(repository.global, "gitconfig") },
		});
	});
}

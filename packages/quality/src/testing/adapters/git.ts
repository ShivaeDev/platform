import { resolve } from "node:path";
import { Config, Effect, Option } from "effect";
import { CommandFailed } from "@shivaedev/command/CommandFailed.ts";
import { commandOutput, runCommand } from "@shivaedev/command/runCommand.ts";
import { isolatedGitEnvironment } from "@shivaedev/test-story/server/isolatedGit.ts";

const INHERITED = Object.fromEntries(
	["HOME", "HEAVY_PROCESS_LOCK", "HEAVY_PROCESS_LOCK_ID", "PATH"].flatMap((name) =>
		Option.toArray(Effect.runSync(Config.option(Config.String(name)))).map((value) => [name, value]),
	),
);

export const qualityGitEnvironment = isolatedGitEnvironment({
	"GIT_AUTHOR_EMAIL": "quality@example.invalid",
	"GIT_AUTHOR_NAME": "Quality",
	"GIT_COMMITTER_EMAIL": "quality@example.invalid",
	"GIT_COMMITTER_NAME": "Quality",
});

export function isolatedEnvironment(root: string) {
	return { ...INHERITED, ...qualityGitEnvironment, "HEAVY_PROCESS_LOCK": resolve(root, "heavy.lock") };
}

const SETTINGS = [
	"user.name=Quality",
	"user.email=quality@example.invalid",
	"init.defaultBranch=main",
	"commit.gpgsign=false",
	"core.hooksPath=/dev/null",
];

const CONFIGURED = SETTINGS.flatMap((setting) => ["-c", setting]);

export const git = Effect.fn("QualityTesting.git")(function* (root: string, ...args: readonly string[]) {
	return yield* commandOutput("git", [...CONFIGURED, ...args], { cwd: root, env: isolatedEnvironment(root) });
});

export const commitAll = Effect.fn("QualityTesting.commitAll")(function* (root: string, message: string) {
	yield* git(root, "add", "--all");
	yield* git(root, "commit", "--quiet", "--message", message);
});

// git merge exits with 1 when the merge stops on conflicts, which a story sets up on purpose.
export const mergeBranch = Effect.fn("QualityTesting.mergeBranch")(function* (root: string, branch: string) {
	const result = yield* runCommand("git", [...CONFIGURED, "merge", "--quiet", "--no-edit", branch], { cwd: root, env: isolatedEnvironment(root) });
	if (result.exitCode !== 0 && result.exitCode !== 1) {
		const message = `git merge exited with code ${result.exitCode}: ${result.stderr.trim()}`;
		return yield* new CommandFailed({ command: "git", exitCode: result.exitCode, message, stderr: result.stderr.trim() });
	}
	return result.exitCode === 0 ? "merged" : "conflicted";
});

export const branchOff = Effect.fn("QualityTesting.branchOff")(function* (root: string) {
	yield* git(root, "init", "--quiet");
	yield* commitAll(root, "Base");
	yield* git(root, "switch", "--quiet", "--create", "work");
	return root;
});

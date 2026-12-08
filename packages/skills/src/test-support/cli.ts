import process from "node:process";
import { fileURLToPath } from "node:url";
import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";

export const CLI = fileURLToPath(new URL("../cli.ts", import.meta.url));

export const runCli = Effect.fn("SkillsStory.runCli")(function* (repo: string, args: readonly string[]) {
	const { exitCode, stderr, stdout } = yield* runCommand(process.execPath, ["--conditions=@shivaedev/source", CLI, ...args], { cwd: repo });
	return { exit: exitCode, stderr, stdout };
});

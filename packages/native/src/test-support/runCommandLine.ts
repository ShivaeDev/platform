import { Effect, Path } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";

// Runs the command as an application does, and gives what it printed or why it refused.
export const runCommandLine = Effect.fn("NativeStory.runCommandLine")(function* (
	root: string,
	args: readonly string[],
	env: Readonly<Record<string, string>> = {},
) {
	const path = yield* Path.Path;
	const cli = path.join(import.meta.dirname, "../../tooling/source.ts");
	const { exitCode, stderr, stdout } = yield* runCommand("node", ["--conditions=@shivaedev/source", cli, ...args], {
		cwd: root,
		env,
		extendEnv: true,
	});
	return exitCode === 0 ? stdout.trim().split("\n") : `refused: ${stderr.trim().replace("shivaedev-native: ", "")}`;
});

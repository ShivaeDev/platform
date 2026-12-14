import { Effect, Path } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";

// Runs the command as an application does, and gives what it printed or why it refused.
export const runSync = Effect.fn("NativeStory.runSync")(function* (root: string, args: readonly string[], searched?: string) {
	const path = yield* Path.Path;
	const cli = path.join(import.meta.dirname, "../../tooling/source.ts");
	const { exitCode, stderr, stdout } = yield* runCommand("node", ["--conditions=@shivaedev/source", cli, "sync", ...args], {
		cwd: root,
		...(searched === undefined ? {} : { env: { "PATH": searched } }),
		extendEnv: true,
	});
	return exitCode === 0 ? stdout.trim().split("\n") : `refused: ${stderr.trim()}`;
});

import { Effect } from "effect";
import { type CommandOptions, runCommand } from "@shivaedev/command/runCommand.ts";
import { binOf, type Installed } from "#installed.ts";
import { SyncFailed } from "#SyncFailed.ts";

// Runs a command of an installed package in the application, showing what it printed only when it fails. It gets the environment of this
// command with these changes, where undefined takes a variable out.
export const runTool = Effect.fn("Native.runTool")(function* (
	root: string,
	tool: Installed,
	command: string,
	args: readonly string[],
	env: CommandOptions["env"] = {},
) {
	const bin = yield* binOf(tool, command);
	const { exitCode, stderr, stdout } = yield* runCommand("node", [bin, ...args], { cwd: root, env, extendEnv: true });
	if (exitCode !== 0) {
		const printed = [stdout, stderr].map((text) => text.trim()).filter((text) => text !== "");
		return yield* new SyncFailed({ message: [`${command} ${args.join(" ")} failed:`, ...printed].join("\n") });
	}
});

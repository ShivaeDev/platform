import process from "node:process";
import { fileURLToPath } from "node:url";
import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";

export interface CliRun {
	readonly code: number;
	readonly stderr: string;
	readonly stdout: string;
}

export const runCli = Effect.fn("BrowserStory.runCli")(function* (root: string, url: string, args: readonly string[], password: string | undefined) {
	const { exitCode, stderr, stdout } = yield* runCommand(
		process.execPath,
		["--conditions=@shivaedev/source", fileURLToPath(new URL("../cli.ts", import.meta.url)), "--url", url, ...args],
		{
			cwd: root,
			env: {
				"BROWSER_CHECK_PASSWORD": password,
			},
			extendEnv: true,
		},
	);
	const run: CliRun = { code: exitCode, stderr, stdout };
	return run;
});

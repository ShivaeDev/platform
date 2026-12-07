import { Effect, type PlatformError, Stream } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";
import { CommandFailed } from "#CommandFailed.ts";

export interface CommandOptions {
	readonly cwd?: string | undefined;
	readonly env?: Readonly<Record<string, string | undefined>> | undefined;
	readonly extendEnv?: boolean | undefined;
	readonly input?: string | undefined;
}

export interface CommandResult {
	readonly exitCode: number;
	readonly stderr: string;
	readonly stdout: string;
}

const EXCERPT = 2000;

function excerpt(stderr: string) {
	const trimmed = stderr.trim();
	return trimmed.length <= EXCERPT ? trimmed : `…${trimmed.slice(-EXCERPT)}`;
}

export const runCommand = Effect.fn("Command.runCommand")(function* (command: string, args: readonly string[], options: CommandOptions = {}) {
	const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
	return yield* Effect.scoped(
		Effect.gen(function* () {
			const child = yield* spawner.spawn(
				ChildProcess.make(command, args, {
					...(options.cwd === undefined ? {} : { cwd: options.cwd }),
					...(options.env === undefined ? {} : { env: { ...options.env } }),
					...(options.extendEnv === undefined ? {} : { extendEnv: options.extendEnv }),
					stdin: options.input === undefined ? "ignore" : Stream.make(new TextEncoder().encode(options.input)),
				}),
			);
			const [stdout, stderr, exitCode] = yield* Effect.all(
				[Stream.mkString(Stream.decodeText(child.stdout)), Stream.mkString(Stream.decodeText(child.stderr)), child.exitCode],
				{ concurrency: "unbounded" },
			);
			return { exitCode: Number(exitCode), stderr, stdout } satisfies CommandResult;
		}),
	);
});

export const commandOutput = Effect.fn("Command.commandOutput")(function* (command: string, args: readonly string[], options: CommandOptions = {}) {
	const result = yield* runCommand(command, args, options);
	if (result.exitCode !== 0) {
		const stderr = excerpt(result.stderr);
		const message = `${command} exited with code ${result.exitCode}${stderr === "" ? "" : `: ${stderr}`}`;
		return yield* new CommandFailed({ command, exitCode: result.exitCode, message, stderr });
	}
	return result.stdout;
});

export function missingExecutable(error: PlatformError.PlatformError) {
	return error.reason._tag === "NotFound";
}

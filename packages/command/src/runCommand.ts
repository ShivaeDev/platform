import { type Duration, Effect, type PlatformError, Stream } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";
import { CommandFailed } from "#CommandFailed.ts";

export interface CommandOptions {
	readonly cwd?: string | undefined;
	readonly env?: Readonly<Record<string, string | undefined>> | undefined;
	readonly extendEnv?: boolean | undefined;
	readonly forceKillAfter?: Duration.Input | undefined;
	readonly inherit?: boolean | undefined;
	readonly input?: string | Stream.Stream<string> | undefined;
	readonly interactive?: boolean | undefined;
	readonly killSignal?: ChildProcess.Signal | undefined;
}

export interface CommandResult {
	readonly exitCode: number;
	readonly stderr: string;
	readonly stdout: string;
}

export interface RunningCommand {
	readonly exitCode: Effect.Effect<number, PlatformError.PlatformError>;
	readonly kill: (signal?: ChildProcess.Signal) => Effect.Effect<void, PlatformError.PlatformError>;
	readonly pid: number;
	readonly result: Effect.Effect<CommandResult, PlatformError.PlatformError>;
	readonly stderr: Stream.Stream<string, PlatformError.PlatformError>;
	readonly stdout: Stream.Stream<string, PlatformError.PlatformError>;
}

const EXCERPT = 2000;

function excerpt(stderr: string) {
	const trimmed = stderr.trim();
	return trimmed.length <= EXCERPT ? trimmed : `…${trimmed.slice(-EXCERPT)}`;
}

function stdinOf(options: CommandOptions) {
	if (typeof options.input === "string") {
		return Stream.make(new TextEncoder().encode(options.input));
	}
	if (options.input !== undefined) {
		return Stream.encodeText(options.input);
	}
	return options.interactive === true ? "inherit" : "ignore";
}

const spawnChild = Effect.fnUntraced(function* (command: string, args: readonly string[], options: CommandOptions) {
	const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
	const output = options.inherit === true ? "inherit" : "pipe";
	return yield* spawner.spawn(
		ChildProcess.make(command, args, {
			...(options.cwd === undefined ? {} : { cwd: options.cwd }),
			...(options.env === undefined ? {} : { env: { ...options.env } }),
			...(options.extendEnv === undefined ? {} : { extendEnv: options.extendEnv }),
			...(options.forceKillAfter === undefined ? {} : { forceKillAfter: options.forceKillAfter }),
			...(options.killSignal === undefined ? {} : { killSignal: options.killSignal }),
			stderr: output,
			stdin: stdinOf(options),
			stdout: output,
		}),
	);
});

function running(child: ChildProcessSpawner.ChildProcessHandle, options: CommandOptions): RunningCommand {
	// An inheriting child writes to the caller's own output, so there is nothing to read.
	const stdout = options.inherit === true ? Stream.empty : Stream.decodeText(child.stdout);
	const stderr = options.inherit === true ? Stream.empty : Stream.decodeText(child.stderr);
	const exitCode = Effect.map(child.exitCode, Number);
	// The lines and the collected result read the same pipes, so a caller reads each pipe through one of them.
	return {
		exitCode,
		kill: (signal) => child.kill(signal === undefined ? undefined : { killSignal: signal }),
		pid: Number(child.pid),
		result: Effect.map(
			Effect.all([Stream.mkString(stdout), Stream.mkString(stderr), exitCode], { concurrency: "unbounded" }),
			([out, err, code]) => ({ exitCode: code, stderr: err, stdout: out }),
		),
		stderr: Stream.splitLines(stderr),
		stdout: Stream.splitLines(stdout),
	};
}

export const startCommand = Effect.fn("Command.startCommand")(function* (command: string, args: readonly string[], options: CommandOptions = {}) {
	return running(yield* spawnChild(command, args, options), options);
});

export const runCommand = Effect.fn("Command.runCommand")(function* (command: string, args: readonly string[], options: CommandOptions = {}) {
	return yield* Effect.scoped(Effect.flatMap(spawnChild(command, args, options), (child) => running(child, options).result));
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

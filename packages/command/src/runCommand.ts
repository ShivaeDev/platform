import { Effect, Fiber, type PlatformError, Stream } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";
import { CommandFailed } from "#CommandFailed.ts";

export interface CommandOptions {
	readonly cwd?: string | undefined;
	readonly env?: Readonly<Record<string, string | undefined>> | undefined;
	readonly extendEnv?: boolean | undefined;
	readonly inherit?: boolean | undefined;
	readonly input?: string | undefined;
	readonly interactive?: boolean | undefined;
}

export interface CommandResult {
	readonly exitCode: number;
	readonly stderr: string;
	readonly stdout: string;
}

export interface RunningCommand {
	readonly kill: (signal?: ChildProcess.Signal) => Effect.Effect<void, PlatformError.PlatformError>;
	readonly result: Effect.Effect<CommandResult, PlatformError.PlatformError>;
}

const EXCERPT = 2000;

function excerpt(stderr: string) {
	const trimmed = stderr.trim();
	return trimmed.length <= EXCERPT ? trimmed : `…${trimmed.slice(-EXCERPT)}`;
}

function text(stream: Stream.Stream<Uint8Array, PlatformError.PlatformError>) {
	return Stream.mkString(Stream.decodeText(stream));
}

function stdinOf(options: CommandOptions) {
	if (options.input !== undefined) {
		return Stream.make(new TextEncoder().encode(options.input));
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
			stderr: output,
			stdin: stdinOf(options),
			stdout: output,
		}),
	);
});

function collect(child: ChildProcessSpawner.ChildProcessHandle, options: CommandOptions): Effect.Effect<CommandResult, PlatformError.PlatformError> {
	if (options.inherit === true) {
		return Effect.map(child.exitCode, (exitCode) => ({ exitCode: Number(exitCode), stderr: "", stdout: "" }));
	}
	return Effect.map(
		Effect.all([text(child.stdout), text(child.stderr), child.exitCode], { concurrency: "unbounded" }),
		([stdout, stderr, exitCode]) => ({
			exitCode: Number(exitCode),
			stderr,
			stdout,
		}),
	);
}

export const startCommand = Effect.fn("Command.startCommand")(function* (command: string, args: readonly string[], options: CommandOptions = {}) {
	const child = yield* spawnChild(command, args, options);
	// Reading starts with the child, so a caller working while it runs cannot stall it on a full pipe.
	const collected = yield* Effect.forkScoped(collect(child, options));
	return {
		kill: (signal) => child.kill(signal === undefined ? undefined : { killSignal: signal }),
		result: Fiber.join(collected),
	} satisfies RunningCommand;
});

export const runCommand = Effect.fn("Command.runCommand")(function* (command: string, args: readonly string[], options: CommandOptions = {}) {
	return yield* Effect.scoped(Effect.flatMap(spawnChild(command, args, options), (child) => collect(child, options)));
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

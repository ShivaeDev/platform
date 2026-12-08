import { type Cause, Context, Effect, type PlatformError, Queue, type Scope, Stream } from "effect";
import type { ChildProcessSpawner } from "effect/process";
import { startCommand } from "@shivaedev/command/runCommand.ts";

export interface LineProcess {
	readonly endInput: Effect.Effect<void>;
	readonly exitCode: Effect.Effect<number, PlatformError.PlatformError>;
	readonly stderr: Stream.Stream<string, PlatformError.PlatformError>;
	readonly stdout: Stream.Stream<string, PlatformError.PlatformError>;
	readonly write: (line: string) => Effect.Effect<void>;
}

interface SpawnLineProcessOptions {
	readonly args: readonly string[];
	readonly command: string;
	readonly cwd: string;
}

type SpawnLineProcess = (
	options: SpawnLineProcessOptions,
) => Effect.Effect<LineProcess, PlatformError.PlatformError, Scope.Scope | ChildProcessSpawner.ChildProcessSpawner>;

export const ProcessSpawner = Context.Reference<{ readonly spawn: SpawnLineProcess }>("@shivaedev/agent-codex/ProcessSpawner", {
	defaultValue: () => ({ spawn: spawnLineProcess }),
});

export const spawnLineProcess = Effect.fnUntraced(function* (options: SpawnLineProcessOptions) {
	const input = yield* Queue.unbounded<string, Cause.Done>();
	const running = yield* startCommand(options.command, options.args, {
		cwd: options.cwd,
		forceKillAfter: "5 seconds",
		input: Stream.fromQueue(input),
	});
	return {
		endInput: Queue.end(input).pipe(Effect.asVoid),
		exitCode: running.exitCode,
		stderr: running.stderr,
		stdout: running.stdout,
		write: (line) => Queue.offer(input, `${line}\n`).pipe(Effect.asVoid),
	} satisfies LineProcess;
});

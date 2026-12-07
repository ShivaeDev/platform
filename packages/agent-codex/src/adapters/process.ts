import { type Cause, Context, Effect, type PlatformError, Queue, type Scope, Stream } from "effect";
import type { ChildProcessSpawner } from "effect/process";
import { startCommand } from "@shivaedev/command/runCommand.ts";

export interface LineProcess {
	readonly kill: () => void;
	readonly onExit: (listener: (code: number | null) => void) => void;
	readonly onLine: (listener: (line: string) => void) => void;
	readonly onStderr: (listener: (text: string) => void) => void;
	readonly write: (line: string) => void;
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

interface OutputLine {
	readonly source: "stdout" | "stderr";
	readonly text: string;
}

// The JSON-RPC client registers its listeners after the start, so output that arrives first waits for them.
function listeners() {
	const early: OutputLine[] = [];
	const exitListeners: ((code: number | null) => void)[] = [];
	let exited: { readonly code: number | null } | undefined;
	let lineListener: ((line: string) => void) | undefined;
	let stderrListener: ((text: string) => void) | undefined;
	function deliver(line: OutputLine) {
		if (line.source === "stderr") {
			return stderrListener === undefined ? early.push(line) : stderrListener(line.text);
		}
		const text = line.text.trim();
		if (text.length === 0) {
			return;
		}
		return lineListener === undefined ? early.push({ source: "stdout", text }) : lineListener(text);
	}
	function flush(source: OutputLine["source"]) {
		const waiting = early.filter((line) => line.source === source);
		early.splice(0, early.length, ...early.filter((line) => line.source !== source));
		for (const line of waiting) {
			deliver(line);
		}
	}
	return {
		deliver,
		exit: (code: number | null) => {
			exited = { code };
			for (const listener of exitListeners) {
				listener(code);
			}
		},
		onExit: (listener: (code: number | null) => void) => {
			exitListeners.push(listener);
			if (exited !== undefined) {
				listener(exited.code);
			}
		},
		onLine: (listener: (line: string) => void) => {
			lineListener = listener;
			flush("stdout");
		},
		onStderr: (listener: (text: string) => void) => {
			stderrListener = listener;
			flush("stderr");
		},
	};
}

export const spawnLineProcess = Effect.fnUntraced(function* (options: SpawnLineProcessOptions) {
	const input = yield* Queue.unbounded<string, Cause.Done>();
	const running = yield* startCommand(options.command, options.args, {
		cwd: options.cwd,
		forceKillAfter: "5 seconds",
		input: Stream.fromQueue(input),
	});
	const wired = listeners();
	yield* Effect.forkScoped(
		Effect.all(
			[
				Stream.runForEach(running.stdout, (text) => Effect.sync(() => wired.deliver({ source: "stdout", text }))),
				Stream.runForEach(running.stderr, (text) => Effect.sync(() => wired.deliver({ source: "stderr", text }))),
			],
			{ concurrency: "unbounded", discard: true },
		).pipe(Effect.andThen(running.exitCode), Effect.match({ onFailure: () => wired.exit(null), onSuccess: (code) => wired.exit(code) })),
	);
	return {
		// Closing stdin lets app-server exit cleanly; the scope stops a child that remains alive.
		kill: () => {
			Queue.endUnsafe(input);
		},
		onExit: wired.onExit,
		onLine: wired.onLine,
		onStderr: wired.onStderr,
		write: (line) => {
			Queue.offerUnsafe(input, `${line}\n`);
		},
	} satisfies LineProcess;
});

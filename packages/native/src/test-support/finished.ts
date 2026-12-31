import { Effect, Sink, Stream } from "effect";
import { ChildProcessSpawner } from "effect/process";
import type { ToolAnswer } from "#test/release/World.ts";

// A program that has already ended, for a story that answers in the place of one.
export function finished({ exitCode, stderr, stdout }: ToolAnswer) {
	const [err, out] = [stderr, stdout].map((text) => Stream.make(new TextEncoder().encode(text)));
	const code = ChildProcessSpawner.ExitCode(exitCode);
	return ChildProcessSpawner.makeHandle({
		all: Stream.concat(out ?? Stream.empty, err ?? Stream.empty),
		exitCode: Effect.succeed(code),
		exitStatus: Effect.succeed({ _tag: "Exited", code } as const),
		getInputFd: () => Sink.drain,
		getOutputFd: () => Stream.empty,
		isRunning: Effect.succeed(false),
		kill: () => Effect.void,
		pid: ChildProcessSpawner.ProcessId(1),
		stderr: err ?? Stream.empty,
		stdin: Sink.drain,
		stdout: out ?? Stream.empty,
		unref: Effect.succeed(Effect.void),
	});
}

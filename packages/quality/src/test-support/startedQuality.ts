import process from "node:process";
import { Deferred, Effect, Fiber, Stream } from "effect";
import { startCommand } from "@shivaedev/command/runCommand.ts";
import { qualityArgs } from "#testing/adapters/cli.ts";
import { isolatedEnvironment } from "#testing/adapters/git.ts";

export const startedQuality = Effect.fn("StartedQuality.startedQuality")(function* (root: string, args: readonly string[], readyLine: string) {
	const child = yield* startCommand(process.execPath, qualityArgs(args), { cwd: root, env: isolatedEnvironment(root) });
	const exited = yield* Effect.forkScoped(child.exitCode);
	const ready = yield* Deferred.make<void>();
	const output = { stderr: "", stdout: "" };
	const stdout = yield* child.stdout.pipe(
		Stream.runForEach((line) => {
			output.stdout += `${line}\n`;
			return line.includes(readyLine) ? Deferred.succeed(ready, undefined) : Effect.void;
		}),
		Effect.forkScoped,
	);
	const stderr = yield* child.stderr.pipe(
		Stream.runForEach((line) =>
			Effect.sync(() => {
				output.stderr += `${line}\n`;
			}),
		),
		Effect.forkScoped,
	);
	yield* Effect.raceFirst(
		Deferred.await(ready),
		Effect.flatMap(Fiber.join(exited), (code) => Effect.die(new Error(`quality exited ${code} before it was ready: ${output.stderr}`))),
	);
	const state: { status: number | undefined } = { status: undefined };
	return { child, exited, output, readers: [stdout, stderr], state };
});

export function signalVerbs(engine: Effect.Success<ReturnType<typeof startedQuality>>, tell: (line: string) => void) {
	return {
		isRunning: () => Effect.sync(() => engine.exited.pollUnsafe() === undefined),
		outcome: () => Effect.sync(() => (engine.state.status === 130 ? "interrupted" : `exited ${engine.state.status}`)),
		receives: Effect.fn("StartedQuality.receives")(function* (signal: "SIGINT" | "SIGTERM") {
			tell(`the quality executable receives ${signal}`);
			// The executable passes the signal on to the process it starts under a heap limit. A signal to the process group would reach that one
			// twice, and the second would kill it while it exits.
			process.kill(engine.child.pid, signal);
			engine.state.status = yield* Fiber.join(engine.exited);
			yield* Effect.forEach(engine.readers, Fiber.join);
		}),
		stderr: () => Effect.sync(() => engine.output.stderr),
	};
}

import process from "node:process";
import { fileURLToPath } from "node:url";
import { Deferred, Effect, type PlatformError, Stream } from "effect";
import { type RunningCommand, startCommand } from "@shivaedev/command/runCommand.ts";

interface Finished {
	readonly code: number;
	readonly output: string;
	readonly stderr: string;
	readonly stdout: string;
}

export const EXAMPLE = fileURLToPath(new URL("./example.ts", import.meta.url));

export const scriptProcess = Effect.fn("ScriptStory.scriptProcess")(function* (file: string, greeting: string | undefined) {
	const closed = yield* Deferred.make<Finished, PlatformError.PlatformError>();
	const waiting = yield* Deferred.make<void>();
	let running: RunningCommand | undefined;
	let stdout = "";
	let stderr = "";
	function printed(line: string) {
		stdout += `${line}\n`;
		if (line.includes("waiting for interruption")) {
			Deferred.doneUnsafe(waiting, Effect.void);
		}
	}
	function reported(line: string) {
		stderr += `${line}\n`;
	}
	const collect = Effect.fn("ScriptStory.collect")(function* (child: RunningCommand) {
		yield* Effect.all(
			[
				Stream.runForEach(child.stdout, (line) => Effect.sync(() => printed(line))),
				Stream.runForEach(child.stderr, (line) => Effect.sync(() => reported(line))),
			],
			{
				concurrency: "unbounded",
			},
		);
		const code = yield* child.exitCode;
		return { code, output: `${stdout}${stderr}`, stderr, stdout };
	});
	return {
		finished: () => Deferred.await(closed),
		interrupt: () =>
			Effect.suspend(() => (running === undefined ? Effect.die(new Error("Start the script before interrupting it")) : running.signal("SIGINT"))),
		start: Effect.fn("ScriptStory.start")(function* (args: readonly string[]) {
			const child = yield* startCommand(process.execPath, ["--conditions=@shivaedev/source", file, ...args], {
				env: { "SCRIPT_GREETING": greeting },
				killSignal: "SIGKILL",
			});
			running = child;
			const exit = Effect.exit(collect(child));
			yield* Effect.forkScoped(
				Effect.flatMap(exit, (done) =>
					Effect.sync(() => {
						Deferred.doneUnsafe(closed, done);
						Deferred.doneUnsafe(waiting, Effect.die(new Error(`Script exited before waiting: ${stdout}${stderr}`)));
					}),
				),
			);
		}),
		waiting: () => Deferred.await(waiting),
	};
});

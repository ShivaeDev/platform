import { Worker } from "node:worker_threads";
import { Effect } from "effect";
import { SetupFailure } from "#failure.ts";

// Only an answer succeeds. A thread that throws, outgrows its heap or stops without an answer fails the caller, whatever its exit code.
export function inThread<TAnswer>(module: string, data: unknown): Effect.Effect<TAnswer, SetupFailure> {
	return Effect.callback((resume) => {
		const thread = new Worker(new URL(import.meta.resolve(module)), { workerData: data });
		thread.once("message", (answer: TAnswer) => resume(Effect.succeed(answer)));
		thread.once("error", (cause) => {
			const outgrown = cause instanceof Error && "code" in cause && cause.code === "ERR_WORKER_OUT_OF_MEMORY";
			const advice = "a thread reached the heap limit of the run; raise it with NODE_OPTIONS=--max-old-space-size=<megabytes>, which Quality keeps.";
			resume(outgrown ? Effect.fail(new SetupFailure({ cause, message: advice })) : Effect.die(cause));
		});
		thread.once("exit", (code) => resume(Effect.die(new Error(`a thread stopped with exit code ${code} before it answered`))));
		return Effect.promise(() => thread.terminate());
	});
}

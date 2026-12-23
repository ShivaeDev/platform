import { Effect } from "effect";
import type { initializeWorkerRelease } from "#worker-release/initialize.ts";

export function registerWorkerRelease(state: Effect.Success<typeof initializeWorkerRelease>) {
	return Effect.fn("WorkerRelease.register")(function* <E>(control: (active: boolean) => Effect.Effect<void, E>) {
		const registered = Effect.suspend(() => control(state.active));
		const detach = Effect.sync(() => {
			state.controls.delete(registered);
		});
		const attach = Effect.gen(function* () {
			// A scope closes in reverse, so workers that the control starts in it must come after the removal: the release then still waits for them while they stop.
			yield* Effect.addFinalizer(() => state.lock.withPermits(1)(detach));
			state.controls.add(registered);
			yield* state.registered.open;
			yield* registered;
		});
		return yield* state.lock.withPermits(1)(attach).pipe(Effect.uninterruptible);
	});
}
// Measured: the files of #3352.

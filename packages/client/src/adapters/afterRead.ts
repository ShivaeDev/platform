import { Effect } from "effect";

// An atom that is being read cannot refresh itself, so what follows from its value waits until the read is over.
export function afterRead(effect: Effect.Effect<unknown, unknown>): void {
	queueMicrotask(() => Effect.runFork(Effect.ignore(effect)));
}

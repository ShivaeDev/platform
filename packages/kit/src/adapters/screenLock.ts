import { Effect } from "effect";

// A phone may refuse while its battery is low, and then the screen goes dark as it always does.
export const screenLock = Effect.acquireRelease(
	Effect.tryPromise(() => navigator.wakeLock.request("screen")),
	(lock) => Effect.ignore(Effect.tryPromise(() => lock.release())),
).pipe(Effect.ignore);

import { Effect } from "effect";
import { providerFailure } from "#server/providerFailure.ts";

export function fromStorage<A>(read: () => Promise<A>) {
	return Effect.tryPromise(read).pipe(Effect.catch((error) => providerFailure(error.cause)));
}

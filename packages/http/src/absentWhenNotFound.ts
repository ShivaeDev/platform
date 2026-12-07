import { Effect, Option } from "effect";
import { isRemoteStatusError } from "#errors.ts";

// A 404 is the API answering that the thing does not exist, so it succeeds as an absent value.
export function absentWhenNotFound<A, E, R>(read: Effect.Effect<A, E, R>): Effect.Effect<Option.Option<A>, E, R> {
	return read.pipe(
		Effect.map(Option.some),
		Effect.catchIf(
			(error) => isRemoteStatusError(error) && error._tag === "RemoteNotFound",
			() => Effect.succeed(Option.none()),
		),
	);
}

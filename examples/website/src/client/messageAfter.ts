import { type Duration, Effect, Stream } from "effect";

export function messageAfter<M>(delay: Duration.Input, message: M) {
	return Stream.fromEffect(Effect.delay(Effect.succeed(message), delay));
}

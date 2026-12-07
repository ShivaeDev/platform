import { Deferred, Effect, type Tracer } from "effect";

// A tracer creates and ends spans synchronously, outside any fiber, so completing the signal needs the unsafe Deferred API.
export function spanEnded(span: Tracer.NativeSpan): Deferred.Deferred<void> {
	const ended = Deferred.makeUnsafe<void>();
	const end = span.end.bind(span);
	span.end = (time, exit) => {
		end(time, exit);
		Deferred.doneUnsafe(ended, Effect.void);
	};
	return ended;
}

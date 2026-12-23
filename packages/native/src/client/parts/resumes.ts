import { Effect } from "effect";
import type { PhoneShell } from "#client/PhonePart.ts";
import { signal } from "#client/parts/signal.ts";

// Holds a value whenever the person has come back to the app since the last look.
export const resumes = Effect.fnUntraced(function* ({ onResume }: PhoneShell) {
	const { give, given } = yield* signal;
	yield* Effect.acquireRelease(
		Effect.sync(() => onResume(give)),
		(stop) => Effect.sync(stop),
	);
	return given;
});

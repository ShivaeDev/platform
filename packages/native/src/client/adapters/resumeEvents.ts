import { Effect } from "effect";
import { listen } from "#client/adapters/phoneCalls.ts";

// One listener on the phone for all who ask, because a plugin confirms a listener only after a while and cannot refuse it later.
export const resumeEvents = Effect.gen(function* () {
	const listeners = new Set<() => void>();
	yield* listen(({ app }) =>
		app.addListener("resume", () => {
			for (const listener of listeners) {
				listener();
			}
		}),
	);
	return (listener: () => void) => {
		listeners.add(listener);
		return () => {
			listeners.delete(listener);
		};
	};
});

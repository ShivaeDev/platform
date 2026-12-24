import { Effect, type Scope } from "effect";
import { type ComponentType, createElement } from "react";
import { FailureScreen } from "#client/FailureScreen.ts";
import { startClient } from "#client/start.ts";

export interface FailedStart {
	readonly retry: () => void;
	readonly retrying: boolean;
}

function CouldNotOpen(failed: FailedStart) {
	return createElement(FailureScreen, {
		...failed,
		action: "Try again",
		message: "The app could not open. If this happens again, restart your phone.",
	});
}

// Runs an app whose start can fail, such as an installed one, for as long as the page stands. After each failure the screen offers another
// start, which draws the app in its place.
export function startWithRetry<E>(
	start: Effect.Effect<unknown, E, Scope.Scope>,
	Failed: ComponentType<FailedStart> = CouldNotOpen,
): Effect.Effect<never> {
	function show(retrying: boolean, retry: () => void) {
		startClient(createElement(Failed, { retry, retrying }));
	}
	const pressed = Effect.callback<void>((resume) => {
		show(false, () => {
			show(true, () => undefined);
			resume(Effect.void);
		});
	});
	const opens: Effect.Effect<unknown, never, Scope.Scope> = Effect.catchCause(start, (cause) =>
		Effect.logError("The app did not start", cause).pipe(Effect.andThen(pressed), Effect.andThen(Effect.suspend(() => opens))),
	);
	return opens.pipe(Effect.andThen(Effect.never), Effect.scoped);
}

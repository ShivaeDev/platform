import * as Effect from "effect/Effect";
import { consoleLine } from "#server/adapters/consoleLine.ts";

function checked(errors: readonly (readonly unknown[])[], recording: unknown) {
	if (console.error !== recording) {
		return Effect.die(
			new Error(["Something still replaced console.error when the story ended.", "help: restore console.error in the kit's finalizer."].join("\n")),
		);
	}
	const [logged] = errors;
	if (logged !== undefined) {
		return Effect.die(
			new Error(
				[
					`The story logged ${errors.length === 1 ? "one console error" : `${errors.length} console errors`}; the first:`,
					consoleLine(logged),
					"help: an error on the browser's console is a fault: fix the page or the story.",
				].join("\n"),
			),
		);
	}
	return Effect.void;
}

// Each DOM story owns its guard: a kit module that registers a Vitest hook reaches only the first test file that loads it on a worker. A plain
// wrapper, not a Vitest spy, because vi.spyOn hands every caller the same spy and a kit's own capture would take the guard's record with it.
const failOnConsoleErrors = Effect.gen(function* () {
	const errors: (readonly unknown[])[] = [];
	function recording(...args: unknown[]): void {
		errors.push(args);
	}
	yield* Effect.acquireRelease(
		Effect.sync(() => {
			const original = console.error;
			console.error = recording;
			return original;
		}),
		(original) =>
			Effect.sync(() => {
				console.error = original;
			}),
	);
	yield* Effect.addFinalizer(() => Effect.suspend(() => checked(errors, recording)));
});

export function guardConsoleErrors<A, E, R>(story: Effect.Effect<A, E, R>) {
	return Effect.andThen(failOnConsoleErrors, story);
}

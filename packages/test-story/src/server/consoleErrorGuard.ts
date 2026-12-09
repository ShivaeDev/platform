import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import { consoleLine } from "#server/adapters/consoleLine.ts";

interface Guard {
	readonly caughtErrors: unknown[];
	readonly consoleErrors: (readonly unknown[])[];
	readonly expectations: { caught: boolean }[];
}

export const ConsoleErrorGuard = Context.Reference<Guard | undefined>("@shivaedev/test-story/ConsoleErrorGuard", {
	defaultValue: () => undefined,
});

export const expectCaughtError = Effect.fnUntraced(function* (matches: (error: unknown) => boolean) {
	const guard = yield* ConsoleErrorGuard;
	if (guard === undefined) {
		return yield* Effect.die(
			new Error(
				"expectCaughtError ran outside a DOM story.\nhelp: yield it from a verb or story body, where test-story guards the story's console errors.",
			),
		);
	}
	const expectation = { caught: false };
	guard.expectations.push(expectation);
	return (error: unknown) => {
		if (matches(error)) {
			expectation.caught = true;
		} else {
			guard.caughtErrors.push(error);
		}
	};
});

function checked({ caughtErrors, consoleErrors, expectations }: Guard, recording: unknown) {
	if (console.error !== recording) {
		return Effect.die(
			new Error(
				[
					"A capture still held console.error when the story ended.",
					"help: acquire captureReactWarnings in the story's scope, or restore console.error in the kit's finalizer.",
				].join("\n"),
			),
		);
	}
	const [logged] = consoleErrors;
	if (logged !== undefined) {
		return Effect.die(
			new Error(
				[
					`The story logged ${consoleErrors.length === 1 ? "one console error" : `${consoleErrors.length} console errors`}; the first:`,
					consoleLine(logged),
					"help: React reports warnings through console.error. Fix the component or the story; a kit that expects a warning reads it with",
					"      captureReactWarnings, and a kit that calls React's act calls reactAct from client/reactAct.ts instead.",
				].join("\n"),
			),
		);
	}
	const [caught] = caughtErrors;
	if (caught !== undefined) {
		return Effect.die(
			new Error(
				[
					"An error boundary caught an error the story did not expect:",
					consoleLine([caught]),
					"help: pass expectCaughtError(matches) as the root's onCaughtError for a failure the story expects.",
				].join("\n"),
			),
		);
	}
	if (!expectations.every(({ caught: done }) => done)) {
		return Effect.die(
			new Error(
				[
					"The story expected an error boundary to catch an error, and none did.",
					"help: the screen rendered without the failure the story declared; check the story's trait or drop expectCaughtError.",
				].join("\n"),
			),
		);
	}
	return Effect.void;
}

// Each DOM story owns its guard: a kit module that registers a Vitest hook reaches only the first test file that loads it on a worker. A plain
// wrapper, not a Vitest spy, because vi.spyOn hands every caller the same spy and a kit's own capture would take the guard's record with it.
const failOnConsoleErrors = Effect.gen(function* () {
	const guard = yield* Effect.acquireRelease(
		Effect.sync(() => {
			const original = console.error;
			const opened: Guard = { caughtErrors: [], consoleErrors: [], expectations: [] };
			function recording(...args: unknown[]): void {
				opened.consoleErrors.push(args);
			}
			console.error = recording;
			return { opened, original, recording };
		}),
		({ original }) =>
			Effect.sync(() => {
				console.error = original;
			}),
	);
	yield* Effect.addFinalizer(() => Effect.suspend(() => checked(guard.opened, guard.recording)));
	return guard.opened;
});

export function guardConsoleErrors<A, E, R>(story: Effect.Effect<A, E, R>) {
	return Effect.flatMap(failOnConsoleErrors, (guard) => Effect.provideService(story, ConsoleErrorGuard, guard));
}

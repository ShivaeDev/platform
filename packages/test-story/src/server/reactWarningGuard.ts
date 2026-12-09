import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import { consoleLine } from "#server/adapters/consoleLine.ts";

interface Guard {
	readonly caughtErrors: unknown[];
	readonly consoleErrors: (readonly unknown[])[];
	readonly expectations: { caught: boolean }[];
}

export const ReactWarningGuard = Context.Reference<Guard | undefined>("@shivaedev/test-story/ReactWarningGuard", {
	defaultValue: () => undefined,
});

export const expectCaughtError = Effect.fnUntraced(function* (matches: (error: unknown) => boolean) {
	const guard = yield* ReactWarningGuard;
	if (guard === undefined) {
		return yield* Effect.die(
			new Error(
				"expectCaughtError ran outside a DOM story.\nhelp: yield it from a verb or story body, where test-story guards the story's React warnings.",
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

// A live screen receives pushes while the story drives another screen or the database, so React's act warning reports timing the
// story does not control; the screen driver waits and reads inside act, which is what the warning protects.
const outsideAct = /not wrapped in act\(/u;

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
					"      captureReactWarnings.",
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
export const failOnReactWarnings = Effect.gen(function* () {
	const guard = yield* Effect.acquireRelease(
		Effect.sync(() => {
			const original = console.error;
			const opened: Guard = { caughtErrors: [], consoleErrors: [], expectations: [] };
			function recording(...args: unknown[]): void {
				if (!outsideAct.test(String(args[0]))) {
					opened.consoleErrors.push(args);
				}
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

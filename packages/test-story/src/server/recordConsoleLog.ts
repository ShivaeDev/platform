import * as Effect from "effect/Effect";

// A plain wrapper, not a Vitest spy: vi.spyOn hands every caller the same spy, so a kit that spies on console.log and restores it would take
// the record with it. A kit's own spy that calls through still reaches this wrapper.
export function recordConsoleLog(keeps: (args: readonly unknown[]) => boolean) {
	return Effect.acquireRelease(
		Effect.sync(() => {
			const original = console.log;
			const lines: (readonly unknown[])[] = [];
			function recording(...args: unknown[]): void {
				if (keeps(args)) {
					lines.push(args);
				}
				original.apply(console, args);
			}
			console.log = recording;
			return { lines, original, recording };
		}),
		({ original, recording }) =>
			Effect.sync(() => {
				if (console.log === recording) {
					console.log = original;
				}
			}),
	).pipe(Effect.map(({ lines }) => lines));
}

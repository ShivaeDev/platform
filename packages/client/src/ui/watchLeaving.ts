import { Effect } from "effect";
import { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { runningCommands } from "@shivaedev/contract/runningCommands.ts";
import { afterRead } from "#adapters/afterRead.ts";
import { withServices } from "#adapters/withServices.ts";
import { isOpening } from "#ui/Opening.ts";

// Whether somebody may be on their way to another page: a command runs, such as one that deletes what this page shows, or the next page
// opens. Between two of these steps nothing runs for a moment, so `stays` runs once no component has anything left to do.
export const watchLeaving = Effect.fnUntraced(function* (stays: Effect.Effect<void>) {
	const registry = yield* AtomRegistry;
	const served = yield* withServices<never>();
	let leaving = false;
	const rests = Effect.gen(function* () {
		yield* Effect.yieldNowWith(1);
		leaving = registry.get(runningCommands) || registry.get(isOpening);
		yield* stays;
	});
	function changed(busy: boolean) {
		leaving ||= busy;
		afterRead(served(rests));
	}
	yield* Effect.forEach(
		[runningCommands, isOpening],
		(atom) =>
			Effect.acquireRelease(
				Effect.sync(() => registry.subscribe(atom, changed)),
				(ends) => Effect.sync(ends),
			),
		{ discard: true },
	);
	return () => leaving;
});

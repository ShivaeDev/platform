import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Result from "effect/Result";
import * as Stream from "effect/Stream";
import { screenAct } from "#server/adapters/screenAct.ts";
import { observeScreen } from "#server/observeScreen.ts";
import type { ScreenDriverOptions } from "#server/screenDriver.ts";
import { screenMutations } from "#server/screenMutations.ts";

type WaitOptions = Required<Pick<ScreenDriverOptions, "act">> & {
	readonly activity?: ScreenDriverOptions["activity"];
	readonly clock?: ScreenDriverOptions["clock"];
	readonly pending?: ScreenDriverOptions["pending"];
	readonly transport?: ScreenDriverOptions["transport"];
	readonly observed?: (busy: Effect.Effect<readonly string[]>) => void;
	readonly root: () => HTMLElement;
};

export const waitForScreen = Effect.fnUntraced(function* <A, E>(options: WaitOptions, read: Effect.Effect<A, E>) {
	const { act, root } = options;
	const supplied = options.pending !== undefined || options.activity !== undefined || options.transport !== undefined;
	const changes = yield* Queue.sliding<void>(1);
	yield* screenMutations(root(), changes);
	const busy = yield* observeScreen(options, changes);
	options.observed?.(busy);
	if (options.clock !== undefined) {
		// An answer from the server can start a timer after every earlier one has run, and nothing else tells the waiting screen to move the clock on.
		yield* options.clock.sleepStarts.pipe(
			Stream.runForEach(() => Queue.offer(changes, undefined)),
			Effect.forkScoped({ startImmediately: true }),
		);
	}
	do {
		if (supplied) {
			yield* screenAct(act, Effect.void);
		}
		const idle = (yield* busy).length === 0;
		if (idle) {
			const result = yield* Effect.result(read);
			if (Result.isSuccess(result)) {
				return result.success;
			}
		}
		if (options.clock !== undefined && (yield* screenAct(act, options.clock.advanceNext))) {
			continue;
		}
		// A renderer may show nothing new until its act ends, so once the signals are idle the wait for what the page shows runs outside one.
		yield* idle ? Queue.take(changes) : screenAct(act, Queue.take(changes));
	} while (true);
}, Effect.scoped);

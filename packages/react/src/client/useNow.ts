import { useAtomSuspense } from "@effect/atom-react";
import { Clock, Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { useClock } from "#client/adapters/useClock.ts";
import { type ConnectedClient, useConnection } from "#client/useConnectionStatus.ts";

function ticking(runtime: ConnectedClient["runtime"], interval: number) {
	return runtime.atom((get) =>
		Effect.gen(function* () {
			const update = Effect.gen(function* () {
				const time = yield* Clock.currentTimeMillis;
				get.setSelf(AsyncResult.success(time));
			});
			yield* Effect.forkScoped(Effect.forever(Effect.sleep(interval).pipe(Effect.andThen(update))));
			return yield* Clock.currentTimeMillis;
		}),
	);
}
const nowAtom = Atom.family((runtime: ConnectedClient["runtime"]) => Atom.family((interval: number) => ticking(runtime, interval)));

// The time of this render: a row that arrives between two ticks would otherwise be older than the last one.
export function useNow(interval: number): number {
	// React Compiler would keep the first time that it read.
	"use no memo";
	useAtomSuspense(nowAtom(useConnection().runtime)(interval));
	return useClock()();
}

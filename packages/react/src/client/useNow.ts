import { useAtomMount, useAtomSubscribe } from "@effect/atom-react";
import { Clock, Effect, Equal } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { useReducer } from "react";
import { useClock } from "#client/adapters/useClock.ts";
import { type ConnectedClient, useConnection } from "#client/useConnectionStatus.ts";

type Look = "1 minute" | "1 second";

function ticking(runtime: ConnectedClient["runtime"], look: Look) {
	return runtime.atom((get) =>
		Effect.gen(function* () {
			const update = Effect.gen(function* () {
				const time = yield* Clock.currentTimeMillis;
				get.setSelf(AsyncResult.success(time));
			});
			yield* Effect.forkScoped(Effect.forever(Effect.sleep(look).pipe(Effect.andThen(update))));
			return yield* Clock.currentTimeMillis;
		}),
	);
}
const ticks = Atom.family((runtime: ConnectedClient["runtime"]) => Atom.family((look: Look) => ticking(runtime, look)));

export function useNow<A>(answer: (now: number) => A, look: Look = "1 minute"): A {
	// React Compiler would keep the first time that it read.
	"use no memo";
	const clock = useClock();
	const [, render] = useReducer((renders: number) => renders + 1, 0);
	const atom = ticks(useConnection().runtime)(look);
	const shown = answer(clock());
	// The mount keeps the ticks going while each render subscribes again with its own answer.
	useAtomMount(atom);
	useAtomSubscribe(atom, () => {
		if (!Equal.equals(answer(clock()), shown)) {
			render();
		}
	});
	return shown;
}

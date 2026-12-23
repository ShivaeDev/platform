import { Effect, Stream } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import type { Key } from "@shivaedev/changes/keys.ts";
import { openLiveHints } from "#adapters/openLiveHints.ts";
import { LiveDispatcher } from "#LiveDispatcher.ts";
import type { initialize } from "#live-server/initialize.ts";

export function register(state: Effect.Success<typeof initialize>) {
	return Effect.fn("LiveServer.register")(function* (keys: readonly Key[], syncClient?: string) {
		const reactivity = yield* Reactivity.Reactivity;
		const dispatcher = yield* LiveDispatcher;
		return Stream.unwrap(Effect.map(openLiveHints(state, keys, syncClient), Stream.succeed)).pipe(
			Stream.provideService(Reactivity.Reactivity, reactivity),
			Stream.provideService(LiveDispatcher, dispatcher),
		);
	});
}

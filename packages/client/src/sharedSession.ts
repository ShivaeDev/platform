import { Effect, Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { SessionMemory } from "@shivaedev/identity/client/SessionMemory.ts";
import { atBuild } from "#atBuild.ts";
import { deviceStorage } from "#deviceStorage.ts";

// A sign-in or sign-out in another window of the browser asks again here too.
export function sharedSession<A, E>(answer: Atom.Atom<AsyncResult.AsyncResult<A, E>>, check: Atom.Atom<unknown>) {
	const memory = Atom.make((get) => Effect.provide(SessionMemory, get(deviceStorage)));
	const elsewhere = Atom.make((get) => {
		const { changedElsewhere } = Option.getOrElse(AsyncResult.value(get(memory)), (): Partial<SessionMemory> => ({}));
		const stop = changedElsewhere?.(() => get.refresh(check));
		if (stop !== undefined) {
			get.addFinalizer(stop);
		}
	});
	return Atom.readable(
		(get) => {
			if (get(atBuild)) {
				return AsyncResult.initial<A, E>(true);
			}
			get(elsewhere);
			return get(answer);
		},
		(refresh) => refresh(answer),
	);
}

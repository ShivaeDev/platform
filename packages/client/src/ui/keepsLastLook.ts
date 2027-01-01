import { Effect, Stream } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { lastLook } from "@shivaedev/contract/adapters/lastLook.ts";
import { queryRequest } from "@shivaedev/contract/queryRequest.ts";
import { staysOffTheDevice } from "@shivaedev/contract/storedQueries.ts";
import { pageDrawn } from "#pageDrawn.ts";
import { pageHidden } from "#pageHidden.ts";
import { arrived } from "#ui/Arrived.ts";
import { isWaiting } from "#ui/Waiting.ts";

// Keeps what the page looks like for the next start, as stored answers are kept: for this person, until somebody signs out.
export const keepsLastLook = Effect.fn("Client.keepsLastLook")(function* (person: string, isStillThere: () => boolean) {
	const registry = yield* AtomRegistry.AtomRegistry;
	const look = lastLook(person);
	if (look === undefined) {
		return;
	}
	function mayKeep() {
		const isPrivate = [...registry.getNodes().keys()].some((each) => Atom.isAtom(each) && staysOffTheDevice(queryRequest(each)?.name ?? ""));
		return registry.get(arrived) !== undefined && !registry.get(isWaiting) && isStillThere() && !isPrivate;
	}
	registry.subscribe(pageHidden, (hidden) => hidden && mayKeep() && look.keepsLeft());
	const hasArrived = AtomRegistry.toStream(registry, arrived).pipe(
		Stream.filter((page) => page !== undefined),
		Stream.take(1),
		Stream.runDrain,
	);
	// Somebody may come to a page that only leads on, so an arrival counts once it has stood for a moment.
	const stands = Effect.andThen(hasArrived, Effect.sleep("1 second"));
	yield* (look.shown === undefined ? stands : Effect.raceFirst(pageDrawn(look.shown), stands)).pipe(
		Effect.andThen(Effect.sync(look.shows)),
		Effect.andThen(hasArrived),
		Effect.andThen(Effect.sync(look.arrives)),
		Effect.andThen(Effect.sleep("1 second")),
		Effect.andThen(Effect.sync(() => mayKeep() && look.keepsOpened())),
		Effect.forkScoped,
	);
});

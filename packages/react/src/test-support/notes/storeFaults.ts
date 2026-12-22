import { Deferred, Effect, Stream, SubscriptionRef } from "effect";
import { NoteStore, type StoreCall, StoreDown } from "#test/notes/Store.ts";

export type HoldPoint = "before it runs" | "after it is stored";

interface Hold {
	readonly at: HoldPoint;
	readonly released: Deferred.Deferred<void>;
}

// The database of a bad day: it stops answering some calls, or takes its time over the next one.
export const storeFaults = Effect.gen(function* () {
	const armed = new Map<StoreCall, Hold>();
	const held = yield* SubscriptionRef.make<ReadonlyMap<StoreCall, Hold>>(new Map());
	const down = new Set<StoreCall>();
	function forget(call: StoreCall, hold: Hold) {
		return SubscriptionRef.update(held, (waiting) => new Map([...waiting].filter(([name, other]) => name !== call || other !== hold)));
	}
	function wait(call: StoreCall, hold: Hold) {
		return SubscriptionRef.update(held, (waiting) => new Map(waiting).set(call, hold)).pipe(
			Effect.andThen(Deferred.await(hold.released)),
			Effect.ensuring(forget(call, hold)),
		);
	}
	function through<A, E>(call: StoreCall, effect: Effect.Effect<A, E>): Effect.Effect<A, E | StoreDown> {
		return Effect.suspend((): Effect.Effect<A, E | StoreDown> => {
			if (down.has(call)) {
				return Effect.fail(new StoreDown());
			}
			const hold = armed.get(call);
			armed.delete(call);
			if (hold === undefined) {
				return effect;
			}
			return hold.at === "before it runs" ? Effect.andThen(wait(call, hold), effect) : Effect.tap(effect, wait(call, hold));
		});
	}
	return {
		breaks: (call: StoreCall) => Effect.sync(() => down.add(call)),
		faulty: (store: NoteStore["Service"]) =>
			NoteStore.of({
				add: (draft) => through("add", store.add(draft)),
				list: (owner) => through("list", store.list(owner)),
				read: (id, owner) => through("read", store.read(id, owner)),
				save: (note) => through("save", store.save(note)),
			}),
		held,
		holds: (call: StoreCall) => armed.has(call) || SubscriptionRef.getUnsafe(held).has(call),
		holdsNext: (call: StoreCall, at: HoldPoint) => Effect.map(Deferred.make<void>(), (released) => armed.set(call, { at, released })),
		// The hold is forgotten before its call goes on, so a screen that waits for its work never takes the call for one that still stands.
		letsGo: Effect.fnUntraced(function* (call: StoreCall) {
			const hold = (yield* SubscriptionRef.get(held)).get(call);
			if (hold === undefined) {
				return yield* Effect.die(new Error(`The server is not holding "${call}"`));
			}
			yield* forget(call, hold);
			yield* Deferred.succeed(hold.released, undefined);
		}),
		reaches: (call: StoreCall) => Stream.runHead(Stream.filter(SubscriptionRef.changes(held), (waiting) => waiting.has(call))),
		recovers: Effect.sync(() => down.clear()),
	};
});

export type StoreFaults = Effect.Success<typeof storeFaults>;

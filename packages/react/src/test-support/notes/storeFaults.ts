import { Deferred, Effect, Stream, SubscriptionRef } from "effect";
import { AuthUnavailable, Conflict, Forbidden, TooManyRequests } from "@shivaedev/errors/taxonomy.ts";
import { NoteLocked, NoteStore, NoteSyncing, type Refusal, type StoreCall, StoreDown } from "#test/notes/Store.ts";

export type HoldPoint = "before it runs" | "after it is stored";

interface Hold {
	readonly at: HoldPoint;
	readonly released: Deferred.Deferred<void>;
}

const REFUSALS = {
	AuthUnavailable: new AuthUnavailable({ message: "We cannot check who you are right now." }),
	Conflict: new Conflict({ message: "Somebody else is changing this note." }),
	Forbidden: new Forbidden({ message: "This note is not yours to see." }),
	NoteLocked: new NoteLocked({ message: "This note is locked." }),
	NoteSyncing: new NoteSyncing({ message: "This note is still on its way from your phone." }),
	TooManyRequests: new TooManyRequests({ message: "That was a lot at once. Wait a moment." }),
};

const CRASH = Effect.die(new Error("The notes table has no such column"));
const OUTAGE = Effect.fail(new StoreDown());

export type Failure = "Crash" | "Outage" | keyof typeof REFUSALS;
type RefusedCall = Extract<StoreCall, "pin" | "read" | "save">;
export type AccountCall = "delete-account" | "session" | "sign-out";
export type HostCall = AccountCall | StoreCall;

const ACCOUNT_CALLS: readonly HostCall[] = ["delete-account", "session", "sign-out"] satisfies readonly AccountCall[];

export function isAccountCall(call: HostCall): boolean {
	return ACCOUNT_CALLS.includes(call);
}

// The server of a bad day: it stops answering some calls, or takes its time over the next one.
export const storeFaults = Effect.gen(function* () {
	const asked: HostCall[] = [];
	const armed = new Map<HostCall, Hold>();
	const held = yield* SubscriptionRef.make<ReadonlyMap<HostCall, Hold>>(new Map());
	const down = new Map<HostCall, Effect.Effect<never, StoreDown>>();
	const refused = new Map<RefusedCall, Refusal>();
	function forget(call: HostCall, hold: Hold) {
		return SubscriptionRef.update(held, (waiting) => new Map([...waiting].filter(([name, other]) => name !== call || other !== hold)));
	}
	function wait(call: HostCall, hold: Hold) {
		return SubscriptionRef.update(held, (waiting) => new Map(waiting).set(call, hold)).pipe(
			Effect.andThen(Deferred.await(hold.released)),
			Effect.ensuring(forget(call, hold)),
		);
	}
	function through<A, E>(call: HostCall, effect: Effect.Effect<A, E>): Effect.Effect<A, E | StoreDown> {
		return Effect.suspend((): Effect.Effect<A, E | StoreDown> => {
			asked.push(call);
			const outage = down.get(call);
			if (outage !== undefined) {
				return outage;
			}
			const hold = armed.get(call);
			armed.delete(call);
			if (hold === undefined) {
				return effect;
			}
			return hold.at === "before it runs" ? Effect.andThen(wait(call, hold), effect) : Effect.tap(effect, wait(call, hold));
		});
	}
	function answered<A, E>(call: RefusedCall, effect: Effect.Effect<A, E>): Effect.Effect<A, E | Refusal | StoreDown> {
		return through(
			call,
			Effect.suspend((): Effect.Effect<A, E | Refusal> => {
				const refusal = refused.get(call);
				return refusal === undefined ? effect : Effect.fail(refusal);
			}),
		);
	}
	return {
		breaks: (call: HostCall) => Effect.sync(() => down.set(call, OUTAGE)),
		fails: (call: RefusedCall, failure: Failure) =>
			Effect.sync(() => {
				if (failure === "Crash" || failure === "Outage") {
					down.set(call, failure === "Crash" ? CRASH : OUTAGE);
				} else {
					refused.set(call, REFUSALS[failure]);
				}
			}),
		faulty: (store: NoteStore["Service"]) =>
			NoteStore.of({
				add: (draft) => through("add", store.add(draft)),
				everything: through("everything", store.everything),
				find: (text, owner) => through("find", store.find(text, owner)),
				list: (owner) => through("list", store.list(owner)),
				pin: (id, pinned, owner) => answered("pin", store.pin(id, pinned, owner)),
				read: (id, owner) => answered("read", store.read(id, owner)),
				remove: (id, owner) => through("remove", store.remove(id, owner)),
				restore: (note) => through("restore", store.restore(note)),
				save: (note) => answered("save", store.save(note)),
			}),
		held,
		holds: (call: HostCall) => armed.has(call) || SubscriptionRef.getUnsafe(held).has(call),
		holdsNext: (call: HostCall, at: HoldPoint) => Effect.map(Deferred.make<void>(), (released) => armed.set(call, { at, released })),
		// The hold is forgotten before its call goes on, so a screen that waits for its work never takes the call for one that still stands.
		isDown: (call: HostCall) => down.has(call),
		isHolding: (call: HostCall) => SubscriptionRef.getUnsafe(held).has(call),
		letsGo: Effect.fnUntraced(function* (call: HostCall) {
			const hold = (yield* SubscriptionRef.get(held)).get(call);
			if (hold === undefined) {
				return yield* Effect.die(new Error(`The server is not holding "${call}"`));
			}
			yield* forget(call, hold);
			yield* Deferred.succeed(hold.released, undefined);
		}),
		reaches: (call: HostCall) => Stream.runHead(Stream.filter(SubscriptionRef.changes(held), (waiting) => waiting.has(call))),
		recovers: Effect.sync(() => {
			down.clear();
			refused.clear();
		}),
		through,
		timesAsked: (call: HostCall) => asked.filter((name) => name === call).length,
	};
});

export type StoreFaults = Effect.Success<typeof storeFaults>;

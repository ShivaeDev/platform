import { Effect, SubscriptionRef } from "effect";
import { IDBDatabase, IDBFactory, indexedDB } from "fake-indexeddb";

// The browser's storage for files, which the window of a story does not have. It says while the page still works with it.
export const deviceFiles = Effect.gen(function* () {
	const busy = yield* SubscriptionRef.make(0);
	function counts(change: number) {
		return SubscriptionRef.update(busy, (count) => count + change);
	}
	// Whoever asked goes on first, and may ask for more.
	function during<A extends EventTarget>(work: A, end: string) {
		Effect.runSync(counts(1));
		work.addEventListener(end, () => Effect.runFork(Effect.andThen(Effect.yieldNow, counts(-1))));
		return work;
	}
	const { transaction } = IDBDatabase.prototype;
	const { open } = IDBFactory.prototype;
	yield* Effect.acquireRelease(
		Effect.sync(() => {
			Object.assign(globalThis, { indexedDB });
			Object.assign(IDBFactory.prototype, {
				open(this: IDBFactory, ...given: Parameters<typeof open>) {
					return during(open.apply(this, given), "success");
				},
			});
			Object.assign(IDBDatabase.prototype, {
				transaction(this: IDBDatabase, ...given: Parameters<typeof transaction>) {
					return during(transaction.apply(this, given), "complete");
				},
			});
		}),
		() =>
			Effect.sync(() => {
				Object.assign(IDBDatabase.prototype, { transaction });
				Object.assign(IDBFactory.prototype, { open });
				Reflect.deleteProperty(globalThis, "indexedDB");
			}),
	);
	return SubscriptionRef.changes(busy);
});

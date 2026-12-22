import { Data, Effect, type Semaphore } from "effect";
import { isRecentDraft } from "#draftAge.ts";
import type { DraftOperation, DraftPersistence, DraftStorage } from "#persistence.ts";

const ROOT = "@shivaedev/form/draft/";

export class DraftStorageUnavailable extends Data.TaggedError("DraftStorageUnavailable")<{ readonly cause: unknown }> {}

export function draftOperation<A>(run: () => DraftOperation<A>): Effect.Effect<A, DraftStorageUnavailable> {
	return Effect.suspend(() => {
		const value = run();
		return Effect.isEffect(value) ? value : Effect.succeed(value);
	}).pipe(Effect.catchCause((cause) => Effect.fail(new DraftStorageUnavailable({ cause }))));
}

export interface DraftSession {
	readonly active: boolean;
	// Ends the session at sign-out: its forms stop storing, and every draft of this person goes, also one of an earlier page load.
	readonly drop: () => void;
	readonly id: string;
	readonly keyOf: (key: string) => string;
	readonly now: () => number;
	readonly run: (effect: Effect.Effect<unknown, DraftStorageUnavailable>) => () => void;
	readonly storage: () => DraftOperation<DraftStorage>;
	// Called when the session starts: old drafts go, and so does everything another person left here.
	readonly sweep: () => void;
}

const removeWhere = Effect.fn("DraftSession.removeWhere")(function* (
	open: DraftPersistence["storage"],
	start: string,
	gone: (key: string, raw: string) => boolean,
) {
	const storage = yield* draftOperation(open);
	const keys = yield* draftOperation(() => storage.keys(start));
	yield* Effect.forEach(
		keys,
		Effect.fnUntraced(function* (key) {
			const raw = yield* draftOperation(() => storage.getItem(key));
			if (raw !== null && gone(key, raw)) {
				yield* draftOperation(() => storage.removeItem(key));
			}
		}),
		{ discard: true },
	);
});

function runInTurn(queue: Semaphore.Semaphore, effect: Effect.Effect<unknown, DraftStorageUnavailable>) {
	return Effect.runCallback(Effect.catchTag(queue.withPermit(effect), "DraftStorageUnavailable", () => Effect.void));
}

export function draftSession(id: string, { now, queue, storage }: DraftPersistence): DraftSession {
	const own = `${ROOT}${encodeURIComponent(id)}/`;
	let active = true;
	function run(effect: Effect.Effect<unknown, DraftStorageUnavailable>) {
		return runInTurn(queue, effect);
	}
	return {
		get active() {
			return active;
		},
		drop: () => {
			active = false;
			run(removeWhere(storage, own, () => true));
		},
		id,
		keyOf: (key) => `${own}${key}`,
		now,
		run,
		storage,
		sweep: () => {
			run(removeWhere(storage, ROOT, (key, raw) => !(key.startsWith(own) && isRecentDraft(raw, now()))));
		},
	};
}

export function clearDrafts({ queue, storage }: DraftPersistence): void {
	runInTurn(
		queue,
		removeWhere(storage, ROOT, () => true),
	);
}

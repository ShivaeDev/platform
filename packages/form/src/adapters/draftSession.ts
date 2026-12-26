import { Data, Effect, type Semaphore } from "effect";
import { isRecentDraft } from "#draftAge.ts";
import { fileStays } from "#keptFileKey.ts";
import type { DraftFiles, DraftOperation, DraftPersistence, DraftStorage } from "#persistence.ts";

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
	readonly files: DraftFiles;
	readonly id: string;
	readonly keyOf: (key: string) => string;
	readonly now: () => number;
	readonly run: (effect: Effect.Effect<unknown, DraftStorageUnavailable>) => () => void;
	readonly storage: () => DraftOperation<DraftStorage>;
	// Called when the session starts: old drafts go, and so does everything another person left here.
	readonly sweep: () => void;
}

type Keyed = Pick<DraftStorage, "keys" | "removeItem">;

const removeWhere = Effect.fn("DraftSession.removeWhere")(function* (
	storage: Keyed,
	start: string,
	gone: (key: string) => Effect.Effect<boolean, DraftStorageUnavailable>,
) {
	const keys = yield* draftOperation(() => storage.keys(start));
	yield* Effect.forEach(
		keys,
		Effect.fnUntraced(function* (key) {
			if (yield* gone(key)) {
				yield* draftOperation(() => storage.removeItem(key));
			}
		}),
		{ discard: true },
	);
});

function always() {
	return Effect.succeed(true);
}

function runInTurn(queue: Semaphore.Semaphore, effect: Effect.Effect<unknown, DraftStorageUnavailable>) {
	return Effect.runCallback(Effect.catchTag(queue.withPermit(effect), "DraftStorageUnavailable", () => Effect.void));
}

function removeAll({ files, queue, storage }: DraftPersistence, start: string) {
	runInTurn(
		queue,
		Effect.flatMap(draftOperation(storage), (texts) => removeWhere(texts, start, always)),
	);
	runInTurn(queue, removeWhere(files, start, always));
}

export function draftSession(id: string, persistence: DraftPersistence): DraftSession {
	const { files, now, queue, storage } = persistence;
	const own = `${ROOT}${encodeURIComponent(id)}/`;
	let active = true;
	function run(effect: Effect.Effect<unknown, DraftStorageUnavailable>) {
		return runInTurn(queue, effect);
	}
	const sweepTexts = Effect.gen(function* () {
		const texts = yield* draftOperation(storage);
		yield* removeWhere(texts, ROOT, (key) =>
			key.startsWith(own)
				? Effect.map(
						draftOperation(() => texts.getItem(key)),
						(raw) => raw !== null && !isRecentDraft(raw, now()),
					)
				: always(),
		);
	});
	const sweepFiles = Effect.gen(function* () {
		const texts = yield* Effect.flatMap(draftOperation(storage), (opened) => draftOperation(() => opened.keys(own)));
		yield* removeWhere(files, ROOT, (key) => Effect.succeed(!(key.startsWith(own) && fileStays(key, texts, now()))));
	});
	return {
		get active() {
			return active;
		},
		drop: () => {
			active = false;
			removeAll(persistence, own);
		},
		files,
		id,
		keyOf: (key) => `${own}${key}`,
		now,
		run,
		storage,
		sweep: () => {
			run(sweepTexts);
			run(sweepFiles);
		},
	};
}

export function clearDrafts(persistence: DraftPersistence): void {
	removeAll(persistence, ROOT);
}

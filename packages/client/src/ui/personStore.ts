import { Effect, Option, Schema } from "effect";
import { KeyValueStore } from "effect/persistence";
import { type DraftSession, draftOperation } from "#adapters/draftSession.ts";
import { DRAFT_DAYS } from "#draftAge.ts";

const Kept = Schema.fromJsonString(Schema.Struct({ days: Schema.optionalKey(Schema.Number), updatedAt: Schema.Number, value: Schema.String }));

// What a part keeps for the person who is signed in, as Effect's own store. It goes when they sign out and after so many days, which
// are seven for text, like the drafts of a form.
export function personStore(session: DraftSession, days = DRAFT_DAYS): KeyValueStore.KeyValueStore {
	// It goes on when the part that asked is gone, and only for as long as the person is signed in.
	function change(key: string, value: string | undefined) {
		const own = session.keyOf(key);
		return Effect.sync(() => {
			session.run(
				Effect.flatMap(draftOperation(session.storage), (storage) =>
					draftOperation(() => {
						if (!session.active) {
							return undefined;
						}
						return value === undefined
							? storage.removeItem(own)
							: storage.setItem(own, Schema.encodeSync(Kept)({ days, updatedAt: session.now(), value }));
					}),
				),
			);
		});
	}
	const root = session.keyOf("");
	const keys = session
		.inTurn(Effect.flatMap(draftOperation(session.storage), (storage) => draftOperation(() => storage.keys(root))))
		.pipe(Effect.map((found) => Option.getOrElse(found, () => []).map((key) => key.slice(root.length))));
	return KeyValueStore.makeStringOnly({
		clear: Effect.flatMap(keys, (all) => Effect.forEach(all, (key) => change(key, undefined), { discard: true })),
		get: (key) =>
			session
				.inTurn(Effect.flatMap(draftOperation(session.storage), (storage) => draftOperation(() => storage.getItem(session.keyOf(key)))))
				.pipe(Effect.map((raw) => Option.getOrUndefined(Option.map(Option.flatMap(raw, Schema.decodeUnknownOption(Kept)), ({ value }) => value)))),
		keys,
		remove: (key) => change(key, undefined),
		set: change,
		size: Effect.map(keys, ({ length }) => length),
	});
}

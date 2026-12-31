import { Effect } from "effect";
import { draftOperation } from "@shivaedev/client/adapters/draftSession.ts";
import { PersonDrafts } from "@shivaedev/client/ui/PersonDrafts.ts";

export interface At {
	readonly id: string;
	readonly place?: string;
}

// The device keeps a photo beside the text of its form until it has arrived. `client` clears away what waited too long, by the moment at the
// end of its name.
const session = Effect.fnUntraced(function* ({ id, place }: At) {
	const drafts = yield* PersonDrafts;
	return drafts === undefined || place === undefined ? undefined : { drafts, start: `${drafts.keyOf(place)}/${id}/` };
});

export const keepPhoto = Effect.fnUntraced(function* (at: At, photo: Blob) {
	const kept = yield* session(at);
	if (kept === undefined) {
		return;
	}
	const { drafts, start } = kept;
	const bytes = yield* Effect.promise(() => photo.arrayBuffer());
	// Whoever signed out while the bytes were read leaves nothing behind.
	const keeps = Effect.suspend(() =>
		drafts.active ? draftOperation(() => drafts.files.setItem(`${start}${drafts.now()}`, { bytes, type: photo.type })) : Effect.void,
	);
	yield* drafts.inTurn(keeps);
});

export const keptPhoto = Effect.fnUntraced(function* (at: At) {
	const kept = yield* session(at);
	if (kept === undefined) {
		return;
	}
	const { drafts, start } = kept;
	const found = yield* drafts.inTurn(
		Effect.gen(function* () {
			const [key] = yield* draftOperation(() => drafts.files.keys(start));
			return key === undefined ? undefined : yield* draftOperation(() => drafts.files.getItem(key));
		}),
	);
	return found._tag === "Some" && found.value !== undefined ? new Blob([found.value.bytes], { type: found.value.type }) : undefined;
});

export const forgetPhoto = Effect.fnUntraced(function* (at: At) {
	const kept = yield* session(at);
	if (kept === undefined) {
		return;
	}
	const { drafts, start } = kept;
	yield* drafts.inTurn(
		Effect.flatMap(
			draftOperation(() => drafts.files.keys(start)),
			Effect.forEach((key) => draftOperation(() => drafts.files.removeItem(key)), { discard: true }),
		),
	);
});

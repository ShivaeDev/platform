import { Effect } from "effect";
import { type DraftSession, draftOperation } from "@shivaedev/client/adapters/draftSession.ts";
import { fileAddedAt } from "@shivaedev/client/keptFileKey.ts";

export interface KeptFile {
	readonly addedAt: number;
	readonly file: Blob;
}

export interface KeptFiles {
	readonly forget: (addedAt: number) => void;
	readonly keep: (kept: KeptFile) => void;
	readonly read: (receive: (kept: readonly KeptFile[]) => Effect.Effect<void>) => void;
}

// A file stands under the key of the text it belongs to, so the session can tell which text it waits with.
export function draftFiles(session: DraftSession, place: string): KeptFiles {
	const { files, run } = session;
	const start = `${session.keyOf(place)}/`;
	return {
		forget: (addedAt) => {
			run(draftOperation(() => files.removeItem(`${start}${addedAt}`)));
		},
		keep: ({ addedAt, file }) => {
			run(
				Effect.gen(function* () {
					// Safari can lose what a stored Blob points at, and keeps plain bytes.
					const bytes = yield* Effect.promise(() => file.arrayBuffer());
					yield* draftOperation(() => (session.active ? files.setItem(`${start}${addedAt}`, { bytes, type: file.type }) : undefined));
				}),
			);
		},
		read: (receive) => {
			run(
				Effect.gen(function* () {
					const keys = yield* draftOperation(() => files.keys(start));
					const kept = yield* Effect.forEach(keys, (key) =>
						Effect.map(
							draftOperation(() => files.getItem(key)),
							(stored) => (stored === undefined ? [] : [{ addedAt: fileAddedAt(key), file: new Blob([stored.bytes], { type: stored.type }) }]),
						),
					);
					yield* receive(kept.flat());
				}),
			);
		},
	};
}

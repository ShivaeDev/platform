import { Effect } from "effect";
import { Digest } from "effect/crypto";

// The same files make the same page, on every computer, because this reads them and not the archive, whose compression differs.
export const pageIdentity = Effect.fn("Native.pageIdentity")(function* (files: ReadonlyMap<string, Uint8Array>) {
	const digest = yield* Digest.Digest;
	const lines = yield* Effect.forEach(files, ([file, content]) =>
		Effect.map(digest.digestHex(Digest.sha256, content), (hash) => `${file}\u0000${hash}`),
	);
	return yield* digest.digestHex(Digest.sha256, new TextEncoder().encode(lines.toSorted().join("\n")));
});

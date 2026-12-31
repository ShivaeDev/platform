import { Effect } from "effect";
import { SecureRandom } from "effect/crypto";
import { OnTheirWay } from "@shivaedev/contract/OnTheirWay.ts";
import { shrinkPhoto } from "#client/adapters/shrinkPhoto.ts";
import { departPhoto } from "#client/ui/departPhoto.ts";
import { type At, forgetPhoto, keepPhoto } from "#client/ui/photoOnDevice.ts";

export const choosePhoto = Effect.fnUntraced(function* (file: Blob, place?: string) {
	const at = { id: yield* Effect.sync(() => SecureRandom.uuidV4Unsafe()), ...(place !== undefined && { place }) };
	const onTheirWay = yield* OnTheirWay;
	const photo = yield* Effect.cached(Effect.tap(shrinkPhoto(file), (small) => (onTheirWay.has(at.id) ? keepPhoto(at, small) : Effect.void)));
	yield* departPhoto(at, photo);
	return { id: at.id, photo };
});

// Leaving the page does not stop it, or its place would show it on its way for ever.
export const retryPhoto = Effect.fnUntraced(function* (id: string) {
	yield* Effect.forkDetach(Effect.ignore((yield* OnTheirWay).get(id) ?? Effect.void), { startImmediately: true });
});

export const dropPhoto = Effect.fnUntraced(function* (at: At) {
	(yield* OnTheirWay).delete(at.id);
	yield* forgetPhoto(at);
});

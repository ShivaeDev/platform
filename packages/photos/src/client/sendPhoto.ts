import { Effect } from "effect";
import { SecureRandom } from "effect/crypto";
import { askForPhoto } from "#client/askForPhoto.ts";

const ids = new WeakMap<Blob, string>();

// The page gives a photo its id, so sending it once more after a lost answer adds nothing.
export const sendPhoto = Effect.fn("Photos.sendPhoto")(function* (photo: Blob) {
	const id = ids.get(photo) ?? (yield* Effect.sync(() => SecureRandom.uuidV4Unsafe()));
	ids.set(photo, id);
	yield* putPhoto(id, photo);
	return id;
});

export function putPhoto(id: string, photo: Blob) {
	return Effect.asVoid(askForPhoto(`/${id}`, { body: photo, method: "PUT" }));
}

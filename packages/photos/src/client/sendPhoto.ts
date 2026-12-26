import { Effect, Schema } from "effect";
import { askForPhoto } from "#client/askForPhoto.ts";
import { PhotoId } from "#PhotoId.ts";

const decodeAdded = Schema.decodeUnknownEffect(Schema.Struct({ id: PhotoId }));

const arrived = new WeakMap<Blob, typeof PhotoId.Type>();

// Known only while the page is open, because the server removes a photo that no entry took within a day.
export const sendPhoto = Effect.fn("Photos.sendPhoto")(function* (photo: Blob) {
	const known = arrived.get(photo);
	if (known !== undefined) {
		return known;
	}
	const answer = yield* askForPhoto("", { body: photo, method: "POST" });
	const { id } = yield* Effect.promise(() => answer.json()).pipe(Effect.flatMap(decodeAdded), Effect.orDie);
	arrived.set(photo, id);
	return id;
});

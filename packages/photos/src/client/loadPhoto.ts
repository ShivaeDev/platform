import { Effect } from "effect";
import { pictureUrl } from "#client/adapters/pictureUrl.ts";
import { askForPhoto, unreached } from "#client/askForPhoto.ts";

export const loadPhoto = Effect.fn("Photos.loadPhoto")(function* (id: string) {
	const answer = yield* askForPhoto(`/${id}`);
	return yield* pictureUrl(yield* Effect.tryPromise(() => answer.blob()).pipe(Effect.catchTag("UnknownError", () => unreached)));
});

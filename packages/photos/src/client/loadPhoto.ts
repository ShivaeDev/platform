import { Effect } from "effect";
import { fileUrl } from "@shivaedev/react/client/adapters/fileUrl.ts";
import { askForPhoto, unreached } from "#client/askForPhoto.ts";

export const loadPhoto = Effect.fn("Photos.loadPhoto")(function* (id: string) {
	const answer = yield* askForPhoto(`/${id}`);
	return yield* fileUrl(yield* Effect.tryPromise(() => answer.blob()).pipe(Effect.catchTag("UnknownError", () => unreached)));
});

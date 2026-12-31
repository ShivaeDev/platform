import { Effect } from "effect";
import { HtmlFiles } from "effect/ui/html";
import { askForPhoto, unreached } from "#client/askForPhoto.ts";

export const loadPhoto = Effect.fn("Photos.loadPhoto")(function* (id: string) {
	const answer = yield* askForPhoto(`/${id}`);
	const photo = yield* Effect.tryPromise(() => answer.blob()).pipe(Effect.catchTag("UnknownError", () => unreached));
	return yield* Effect.orDie(HtmlFiles.readAsDataUrl(photo));
});

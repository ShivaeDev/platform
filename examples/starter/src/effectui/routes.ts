import { Schema } from "effect";
import { Route } from "effect/ui";

const NoteId = Schema.NumberFromString.check(Schema.isInt(), Schema.isGreaterThan(0));

export const AppRoute = Route.union({
	Note: Route.make("/notes/:noteId", { params: { noteId: NoteId } }),
	Notes: Route.make("/"),
	NotFound: Route.make("/*"),
});

import { Effect, Schema, Stream } from "effect";
import { InvalidDraft, NoteMissing, Notes } from "#test/notes.ts";

class Other extends Schema.TaggedError<Other>()("Other", {}) {}

Notes.of({
	"notes.$changes": () => Stream.never,
	"notes.create": () => Effect.fail(new InvalidDraft({ field: "title", message: "" })),
	"notes.get": () => Effect.fail(new Other()),
	"notes.list": () => Effect.succeed([]),
	"notes.rename": ({ id }) => Effect.fail(new NoteMissing({ id })),
});

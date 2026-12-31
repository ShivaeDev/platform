import { Effect, Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { NotesRepository } from "#modules/notes/server/Repository.ts";

export const CountWords = defineQueue({
	name: "count-note-words",
	queue: { expireInSeconds: 60 },
	schema: Schema.Struct({ noteId: Schema.Number }),
	subject: [{ field: "noteId", label: "Note" }],
});

export const countWords = CountWords.handle(({ noteId }) =>
	Effect.gen(function* () {
		const repository = yield* NotesRepository;
		const rows = yield* repository.findMany({ where: { id: noteId, userId: anyone, wordCount: null } });
		for (const row of rows) {
			yield* repository.update({ ...row, wordCount: row.title.split(/\s+/u).length });
		}
	}).pipe(Effect.withSpan("CountWords", { kind: "consumer" })),
);

import { Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { makePgBoss } from "@shivaedev/jobs/server/service.ts";

export const CountWords = defineQueue({
	label: "Word counts",
	name: "count-note-words",
	queue: { expireInSeconds: 60 },
	schema: Schema.Struct({ noteId: Schema.Number }),
	subject: [{ field: "noteId", label: "Note" }],
});

export const NoteJobs = makePgBoss("app/NoteJobs", [CountWords.name]);

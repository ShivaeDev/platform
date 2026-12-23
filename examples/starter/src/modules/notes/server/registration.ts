import { Layer } from "effect";
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { migrationsIn } from "@shivaedev/server/migrationsIn.ts";
import { Statistics } from "#modules/notes/admin/Statistics.ts";
import { Notes } from "#modules/notes/Notes.ts";
import { jsonPlaceholderNotes } from "#modules/notes/server/jsonPlaceholder.ts";
import { NotesRepository } from "#modules/notes/server/Repository.ts";
import { noteJobs } from "#modules/notes/server/worker.ts";

export const notesRegistration = {
	admin: [Statistics],
	migrations: migrationsIn(import.meta.dirname),
	module: Notes,
	ports: Layer.merge(jsonPlaceholderNotes, noteJobs.producer),
	queues: noteJobs.queues,
	services: NotesRepository.layer,
	workers: noteJobs.workers,
} satisfies AppModule;

import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { migrationsIn } from "@shivaedev/server/migrationsIn.ts";
import { Statistics } from "#modules/notes/admin/Statistics.ts";
import { Notes } from "#modules/notes/Notes.ts";
import { countWords } from "#modules/notes/server/jobs.ts";
import { jsonPlaceholderNotes } from "#modules/notes/server/jsonPlaceholder.ts";
import { NotesRepository } from "#modules/notes/server/Repository.ts";

export const notesRegistration = {
	admin: [Statistics],
	jobs: [countWords],
	migrations: migrationsIn(import.meta.dirname),
	module: Notes,
	ports: jsonPlaceholderNotes,
	services: NotesRepository.layer,
} satisfies AppModule;

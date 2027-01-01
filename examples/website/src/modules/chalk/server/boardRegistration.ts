import { Layer } from "effect";
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { migrationsIn } from "@shivaedev/server/migrationsIn.ts";
import { checkText, sweepNote } from "#modules/chalk/server/jobs.ts";
import { NoteReader } from "#modules/chalk/server/note-reader/service.ts";
import { CreatureRepository, FlowerRepository, LineRepository, NoteRepository, WiperPathRepository } from "#modules/chalk/server/repositories.ts";

// What the server needs to run the chalkboard: the job that checks new texts and the one that removes old chalk, the tables, and the access to them.
export const boardRegistration = {
	jobs: [checkText, sweepNote],
	migrations: migrationsIn(import.meta.dirname),
	services: NoteReader.layer.pipe(
		Layer.provideMerge(
			Layer.mergeAll(CreatureRepository.layer, FlowerRepository.layer, LineRepository.layer, NoteRepository.layer, WiperPathRepository.layer),
		),
	),
} satisfies AppModule;

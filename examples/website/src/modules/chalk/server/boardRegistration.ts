import { Layer } from "effect";
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { migrationsIn } from "@shivaedev/server/migrationsIn.ts";
import { check, sweep } from "#modules/chalk/server/jobs.ts";
import { Creatures, FlowerRows, LineRows, NoteRows, RubRows } from "#modules/chalk/server/repositories.ts";

export const boardRegistration = {
	jobs: [check, sweep],
	migrations: migrationsIn(import.meta.dirname),
	services: Layer.mergeAll(Creatures.layer, FlowerRows.layer, LineRows.layer, NoteRows.layer, RubRows.layer),
} satisfies AppModule;

import { Layer } from "effect";
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { migrationsIn } from "@shivaedev/server/migrationsIn.ts";
import { Board } from "#modules/chalk/Board.ts";
import { check, sweep } from "#modules/chalk/server/jobs.ts";
import { Creatures, LineRows, NoteRows, RubRows } from "#modules/chalk/server/repositories.ts";
import { Visitor } from "#modules/chalk/Visitor.ts";

const services = Layer.mergeAll(Creatures.layer, LineRows.layer, NoteRows.layer, RubRows.layer);

export const boardRegistration = {
	jobs: [check, sweep],
	migrations: migrationsIn(import.meta.dirname),
	module: Board,
	services,
} satisfies AppModule;

export const visitorRegistration = { module: Visitor, services } satisfies AppModule;

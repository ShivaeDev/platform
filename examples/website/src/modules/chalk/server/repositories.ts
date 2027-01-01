import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { Creature, creatures, FlowerRow, flowers, Line, lines, Note, notes, WiperPathRow, wiperPaths } from "#modules/chalk/model.ts";

// Typed access to the tables of the chalkboard, one repository for each. Saving a row that equals another one in all its conflictColumns
// updates that row: a visitor has one flower, and a wiper path that a browser sends twice is saved once.
export const CreatureRepository = defineRepository({
	id: "website/CreatureRepository",
	initialize: makeRepository(Creature, { collection: creatures }),
});
export const FlowerRepository = defineRepository({
	id: "website/FlowerRepository",
	initialize: makeRepository(FlowerRow, { collection: flowers, conflictColumns: ["userId"] }),
});
export const NoteRepository = defineRepository({ id: "website/NoteRepository", initialize: makeRepository(Note, { collection: notes }) });
export const LineRepository = defineRepository({
	id: "website/LineRepository",
	initialize: makeRepository(Line, { collection: lines, idColumn: "noteId" }),
});
export const WiperPathRepository = defineRepository({
	id: "website/WiperPathRepository",
	initialize: makeRepository(WiperPathRow, { collection: wiperPaths, conflictColumns: ["creatureId", "key"] }),
});

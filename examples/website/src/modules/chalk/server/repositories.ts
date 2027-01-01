import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { Creature, creatures, FlowerRow, flowers, Line, lines, Note, notes, RubRow, rubs } from "#modules/chalk/model.ts";

export const Creatures = defineRepository({ id: "website/Creatures", initialize: makeRepository(Creature, { collection: creatures }) });
export const FlowerRows = defineRepository({
	id: "website/FlowerRows",
	initialize: makeRepository(FlowerRow, { collection: flowers, conflictColumns: ["userId"] }),
});
export const NoteRows = defineRepository({ id: "website/NoteRows", initialize: makeRepository(Note, { collection: notes }) });
export const LineRows = defineRepository({ id: "website/LineRows", initialize: makeRepository(Line, { collection: lines, idColumn: "noteId" }) });
export const RubRows = defineRepository({
	id: "website/RubRows",
	initialize: makeRepository(RubRow, { collection: rubs, conflictColumns: ["creatureId", "key"] }),
});

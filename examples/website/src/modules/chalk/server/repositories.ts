import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { Creature, creatures, FlowerRow, flowers, Line, lines, Note, notes, WiperPathRow, wiperPaths } from "#modules/chalk/model.ts";

// Typed access to the tables of the chalkboard, one repository for each. Saving a row that equals another one in all its conflictColumns
// updates that row: a visitor has one flower, and a wiper path that a browser sends twice is saved once.
export const CreatureRepository = defineRepository(Creature, { table: creatures });
export const FlowerRepository = defineRepository(FlowerRow, { conflictColumns: ["userId"], table: flowers });
export const NoteRepository = defineRepository(Note, { table: notes });
export const LineRepository = defineRepository(Line, { idColumn: "noteId", table: lines });
export const WiperPathRepository = defineRepository(WiperPathRow, { conflictColumns: ["creatureId", "key"], table: wiperPaths });

import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { Creature, creatures, Note, notes } from "#modules/chalk/model.ts";

export const Creatures = defineRepository({ id: "website/Creatures", initialize: makeRepository(Creature, { collection: creatures }) });
export const NoteRows = defineRepository({ id: "website/NoteRows", initialize: makeRepository(Note, { collection: notes }) });

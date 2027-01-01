import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { keepDeleted } from "@shivaedev/sql/keepDeleted.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { keepsRows, letters } from "#test/letters.ts";

class List extends Model.Class<List>("List")({ id: Schema.String, name: Schema.String, userId: owner(Schema.String) }) {}

export const lists = keepsRows("lists of its people", defineRepository(List, { table: "lists" }));
export const listsWithUndo = keepsRows("lists that somebody can take back", defineRepository(List, { keepsDeleted: true, table: "lists" }));
export const keptDeletedLists = letters.trait("configured", "a migration keeps deleted lists", () => keepDeleted("lists").pipe(Effect.orDie));

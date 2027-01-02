import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { keepDeleted } from "@shivaedev/sql/keepDeleted.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { sharedWith } from "@shivaedev/sql/sharedWith.ts";
import { keepsRows, letters } from "#test/letters.ts";

class List extends Model.Class<List>("List")({ id: Schema.String, name: Schema.String, userId: owner(Schema.String) }) {}
class Member extends Model.Class<Member>("Member")({ clubId: sharedWith(Schema.String), userId: owner(Schema.String, { groupLosesIt: true }) }) {}

export const lists = keepsRows("lists of its people", defineRepository(List, { table: "lists" }));
export const listsWithUndo = keepsRows("lists that somebody can take back", defineRepository(List, { keepsDeleted: true, table: "lists" }));
export const keptDeletedLists = letters.trait("configured", "a migration keeps deleted lists", () => keepDeleted("lists").pipe(Effect.orDie));
export const members = keepsRows("who is in which club", defineRepository(Member, { idColumn: "userId", table: "members" }));

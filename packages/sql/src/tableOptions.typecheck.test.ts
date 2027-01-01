import { Effect, Layer, Schema } from "effect";
import { Model } from "effect/schema";
import { expectTypeOf } from "vitest";
import { defineRepository } from "#defineRepository.ts";
import { owner } from "#owner.ts";
import type { TableOptions } from "#tableOptions.ts";
import { Generated } from "#test/Generated.ts";

const columns = { id: Generated, slug: Schema.String, userId: owner(Schema.String) };
class Note extends Model.Class<Note>("Note")({ ...columns, version: Generated }) {}
class Plain extends Model.Class<Plain>("Plain")(columns) {}
class Vote extends Model.Class<Vote>("Vote")({ itemId: Schema.String, userId: owner(Schema.String), vote: Schema.String }) {}
class Overwritten extends Model.Class<Overwritten>("Overwritten")({ id: Generated, version: Schema.Int }) {}
class Unset extends Model.Class<Unset>("Unset")({ id: Generated, version: Schema.NullOr(Schema.Int) }) {}
class Optional extends Model.Class<Optional>("Optional")({ id: Generated, version: Schema.optional(Schema.Int) }) {}
class Unread extends Model.Class<Unread>("Unread")({ id: Generated, version: Model.GeneratedByDb(Schema.Int) }) {}
class Revision extends Model.Class<Revision>("Revision")({ id: Schema.String, version: Model.FieldExcept(["update"])(Schema.Int) }) {}
class Terms extends Model.Class<Terms>("Terms")({ name: Schema.String, version: Schema.Int }) {}
class Release extends Model.Class<Release>("Release")({ id: Schema.String, version: Schema.String }) {}

const mayLackTheTable: TableOptions<typeof Note> = { table: "notes" };

// @ts-expect-error The table has to be named.
defineRepository(Note, {});
// @ts-expect-error The options have to be there.
defineRepository(Note);
// @ts-expect-error Options that may lack the table would give a repository that takes anything.
defineRepository(Note, mayLackTheTable);
// @ts-expect-error A model without an id needs its key.
defineRepository(Vote, { table: "votes" });
// @ts-expect-error A key names columns of the model.
defineRepository(Vote, { idColumn: "itemID", table: "votes" });
// @ts-expect-error A key names columns of the model.
defineRepository(Vote, { idColumn: ["itemID", "userId"], table: "votes" });
// @ts-expect-error No insert gives the id that the database makes.
defineRepository(Note, { conflictColumns: ["id"], table: "notes" });
// @ts-expect-error A deleted row that is kept does not count as the same.
defineRepository(Plain, { conflictColumns: ["slug"], keepsDeleted: true, table: "notes" });
// @ts-expect-error A table that counts its edits cannot keep deleted rows.
defineRepository(Note, { keepsDeleted: true, table: "notes" });
// @ts-expect-error A misspelt option is named.
defineRepository(Note, { conflictColumn: ["slug"], table: "notes" });
// @ts-expect-error A version that an insert gives and an edit writes refuses no stale edit.
defineRepository(Overwritten, { table: "overwritten" });
// @ts-expect-error Neither does one that older rows lack.
defineRepository(Unset, { table: "unset" });
// @ts-expect-error Neither does one that an edit may leave out.
defineRepository(Optional, { table: "optional" });
// @ts-expect-error A version that no edit gives back refuses no stale edit.
defineRepository(Unread, { table: "unread" });
defineRepository(Revision, { table: "revisions" });
defineRepository(Terms, { idColumn: ["name", "version"], table: "terms" });
defineRepository(Release, { table: "releases" });

const Notes = defineRepository(Note, { table: "notes" });
const Plains = defineRepository(Plain, { table: "plain" });
Effect.gen(function* () {
	const plain = yield* Plains;
	// @ts-expect-error The database makes the id, so no two inserts are the same.
	plain.upsert({ slug: "tea", userId: "ann" }, { updateColumns: ["slug"] });
});
// The layer of another table does not stand in for a forgotten one, also when its name is only known later.
const table: string = "plain";
const NamedLater = defineRepository(Plain, { table });
const forgotten = Layer.effectDiscard(Notes).pipe(Layer.provide([Plains.layer, NamedLater.layer]));
expectTypeOf<Extract<Layer.Services<typeof forgotten>, "table notes">>().toEqualTypeOf<"table notes">();

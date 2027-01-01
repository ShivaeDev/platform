import { type Cause, Context, Effect, Schema, SchemaGetter } from "effect";
import { Model } from "effect/schema";
import type { SqlError } from "effect/sql/SqlError";
import { expectTypeOf } from "vitest";
import type { OptimisticConcurrencyError } from "#repository.ts";
import { makeRepository } from "#test/makeRepository.ts";
import type { UpsertRow } from "#upsertResult.ts";

class Prefix extends Context.Service<Prefix, string>()("@shivaedev/sql/versioned/Prefix") {}
const Name = Schema.String.pipe(
	Schema.decodeTo(Schema.String, {
		decode: SchemaGetter.transformEffect((value: string) => Effect.map(Prefix, (prefix) => value.slice(prefix.length))),
		encode: SchemaGetter.transformEffect((value: string) => Effect.map(Prefix, (prefix) => prefix + value)),
	}),
);
class Document extends Model.Class<Document>("Document")({
	id: Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number }),
	name: Name,
	version: Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number }),
}) {}

class OwnedDocument extends Model.Class<OwnedDocument>("OwnedDocument")({
	id: Schema.NumberFromString,
	name: Name,
	ownerId: Name,
	version: Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number }),
}) {}

class Plain extends Model.Class<Plain>("Plain")({
	id: Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number }),
	name: Name,
}) {}

class OwnedPlain extends Model.Class<OwnedPlain>("OwnedPlain")({ id: Schema.NumberFromString, name: Name, ownerId: Name }) {}

class Stamped extends Model.Class<Stamped>("Stamped")({
	createdAt: Model.DateTimeInsertFromDate,
	id: Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number }),
	title: Schema.String,
	updatedAt: Model.DateTimeUpdateFromDate,
}) {}

const program = Effect.gen(function* () {
	const options = { idColumn: "id", table: "documents" } as const;
	const documents = yield* makeRepository(Document, { ...options });
	const input = { id: 1, name: "draft", version: 0 };
	expectTypeOf<Effect.Error<ReturnType<typeof documents.update>>>().toEqualTypeOf<SqlError | Schema.SchemaError | OptimisticConcurrencyError>();
	expectTypeOf<Effect.Success<ReturnType<typeof documents.update>>>().toEqualTypeOf<Document>();
	expectTypeOf<Effect.Services<ReturnType<typeof documents.update>>>().toEqualTypeOf<Prefix>();
	expectTypeOf<Effect.Services<ReturnType<typeof documents.updateVoid>>>().toEqualTypeOf<Prefix>();
	expectTypeOf<Effect.Services<ReturnType<typeof documents.insert>>>().toEqualTypeOf<Prefix>();
	expectTypeOf<Effect.Services<ReturnType<typeof documents.insertVoid>>>().toEqualTypeOf<Prefix>();
	documents.update(input);
	const stamped = yield* makeRepository(Stamped, { idColumn: "id", table: "stamped" });
	stamped.insert({ title: "draft" });
	stamped.insertMany([{ title: "draft" }]);
	stamped.update({ id: 1, title: "draft" });
	// @ts-expect-error Only generated fields may be left out of an insert.
	stamped.insert({});
	documents.delete(1, 0);
	// @ts-expect-error Versioned delete requires the version that was read.
	documents.delete(1);
	// @ts-expect-error Expected versions are numbers.
	documents.delete(1, "0");
	// @ts-expect-error Versioned update requires the version that was read.
	documents.update({ id: 1, name: "draft" });
	// @ts-expect-error Insert versions are initialized by the repository.
	documents.insert({ name: "draft", version: 5 });
	const idempotent = yield* makeRepository(Document, { ...options, conflictColumns: ["name"] });
	idempotent.insertOrIgnore({ name: "draft" });
	// @ts-expect-error A row that conflicts on its name cannot be found by its key.
	idempotent.insertOrFind({ name: "draft" });
	// @ts-expect-error Versioned conflict repositories do not expose unconditional upserts.
	idempotent.upsert({ name: "draft" }, { updateColumns: ["name"] });
	// @ts-expect-error Versioned conflict repositories do not expose batch upserts.
	idempotent.upsertMany([{ name: "draft" }], { updateColumns: ["name"] });
	// @ts-expect-error Versioned conflict repositories do not expose other conflict writes.
	idempotent.insertManyOrIgnore([{ name: "draft" }]);
	// @ts-expect-error Versioned repositories do not expose unconditional upserts.
	documents.upsert({ name: "draft" }, { updateColumns: ["name"] });
	// @ts-expect-error Versioned repositories do not expose unconditional batch writes.
	documents.insertMany([{ name: "draft" }]);
	// @ts-expect-error Batch conflicts cannot bypass optimistic concurrency.
	documents.insertManyOrIgnore([{ name: "draft" }]);
	// @ts-expect-error Batch upserts cannot bypass optimistic concurrency.
	documents.upsertMany([{ name: "draft" }], { updateColumns: ["name"] });
	const owned = yield* makeRepository(OwnedDocument, {
		conflictColumns: ["id"],
		idColumn: ["id", "ownerId"],
		table: "owned",
	});
	owned.delete({ id: 1, ownerId: "owner" }, 0);
	owned.findById({ id: 1, ownerId: "owner" });
	owned.insertOrIgnore({ id: 1, name: "draft", ownerId: "owner" });
	const written = owned.insertOrFind({ id: 1, name: "draft", ownerId: "owner" });
	expectTypeOf<Effect.Success<typeof written>>().toEqualTypeOf<UpsertRow<OwnedDocument>>();
	expectTypeOf<Effect.Error<typeof written>>().toEqualTypeOf<SqlError | Schema.SchemaError | Cause.NoSuchElementError>();
	expectTypeOf<Effect.Services<typeof written>>().toEqualTypeOf<Prefix>();
	expectTypeOf<Effect.Success<ReturnType<typeof owned.update>>>().toEqualTypeOf<OwnedDocument>();
	expectTypeOf<Effect.Services<ReturnType<typeof owned.delete>>>().toEqualTypeOf<Prefix>();
	// @ts-expect-error Composite versioned deletes require every key column.
	owned.delete({ id: 1 }, 0);
	// @ts-expect-error Composite versioned deletes take a key object.
	owned.delete(1, 0);
	// @ts-expect-error Composite versioned repositories cannot upsert without a version comparison.
	owned.upsert({ id: 1, name: "draft", ownerId: "owner" }, { updateColumns: ["name"] });
	// @ts-expect-error A table that keeps deleted rows has no version.
	makeRepository(Document, { ...options, keepsDeleted: true });
	const draft = { id: 1, name: "draft" };
	const kept = yield* makeRepository(Plain, { ...options, keepsDeleted: true });
	expectTypeOf<Effect.Success<ReturnType<typeof kept.restore>>[number]["name"]>().toEqualTypeOf<string>();
	expectTypeOf<Effect.Services<ReturnType<typeof kept.recentlyDeleted>>>().toEqualTypeOf<Prefix>();
	// @ts-expect-error An id that turned out missing would bring back everything.
	kept.restore({ id: undefined });
	// @ts-expect-error An upsert cannot write to a table that keeps deleted rows.
	makeRepository(Plain, { ...options, conflictColumns: ["name"], keepsDeleted: true });
	const plain = yield* makeRepository(Plain, options);
	// @ts-expect-error Only a repository that keeps deleted rows can bring them back.
	plain.restore({ id: 1 });
	plain.delete(1);
	// @ts-expect-error Unversioned delete retains its one-argument signature.
	plain.delete(1, 0);
	const updated = plain.update(draft);
	expectTypeOf<Effect.Error<typeof updated>>().toEqualTypeOf<SqlError | Schema.SchemaError>();
	const missingResult = plain.update(draft, { onMissing: "fail" });
	expectTypeOf<Effect.Error<typeof missingResult>>().toEqualTypeOf<SqlError | Schema.SchemaError | Cause.NoSuchElementError>();
	expectTypeOf<Effect.Success<typeof missingResult>>().toEqualTypeOf<Plain>();
	expectTypeOf<Effect.Services<typeof missingResult>>().toEqualTypeOf<Prefix>();
	const composite = yield* makeRepository(OwnedPlain, { idColumn: ["id", "ownerId"], table: "owned" });
	const compositeResult = composite.update({ ...draft, ownerId: "owner" }, { onMissing: "fail" });
	expectTypeOf<Effect.Error<typeof compositeResult>>().toEqualTypeOf<SqlError | Schema.SchemaError | Cause.NoSuchElementError>();
	expectTypeOf<Effect.Success<typeof compositeResult>>().toEqualTypeOf<OwnedPlain>();
	expectTypeOf<Effect.Services<typeof compositeResult>>().toEqualTypeOf<Prefix>();
	// @ts-expect-error Opt-in updates retain the full model update input.
	composite.update({ id: 1, name: "draft" }, { onMissing: "fail" });
	// @ts-expect-error Versioned updates retain their optimistic concurrency failure contract.
	owned.update({ ...input, ownerId: "owner" }, { onMissing: "fail" });
});

expectTypeOf(program).toBeObject();

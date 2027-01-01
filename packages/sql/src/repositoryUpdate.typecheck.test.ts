import { Context, DateTime, Effect, Schema, SchemaGetter } from "effect";
import { Model } from "effect/schema";
import { expectTypeOf } from "vitest";
import { jsonb } from "#jsonb.ts";
import { makeRepository } from "#test/makeRepository.ts";

class Prefix extends Context.Service<Prefix, string>()("@shivaedev/sql/partial/Prefix") {}
const Name = Schema.String.pipe(
	Schema.decodeTo(Schema.String, {
		decode: SchemaGetter.transformEffect((value) => Effect.map(Prefix, (prefix) => value.slice(prefix.length))),
		encode: SchemaGetter.transformEffect((value) => Effect.map(Prefix, (prefix) => prefix + value)),
	}),
);
const columns = {
	createdAt: Model.Field({ select: Schema.DateTimeUtcFromDate }),
	details: jsonb(Schema.Struct({ name: Name })),
	id: Schema.NumberFromString,
	name: Name,
	note: Schema.optionalKey(Schema.String),
	owner: Schema.String,
	sequence: Model.Field({ select: Schema.Int, update: Schema.Int }),
	updatedAt: Model.DateTimeUpdateFromDate,
};
class Row extends Model.Class<Row>("Row")(columns) {}
class VersionedRow extends Model.Class<VersionedRow>("VersionedRow")({
	...columns,
	version: Model.Field({ select: Schema.Int, update: Schema.Int }),
}) {}

const program = Effect.gen(function* () {
	const options = { idColumn: "id", table: "rows" } as const;
	const rows = yield* makeRepository(Row, options);
	const row = yield* rows.findById(1);
	rows.update(row);
	rows.updateVoid(row);
	const { updatedAt, ...rest } = row;
	rows.update(rest);
	// @ts-expect-error A full update sets the time itself; another time is named in columns.
	rows.update({ ...rest, updatedAt: DateTime.makeUnsafe(0) });
	const partial = rows.update({ id: 1, name: "Published" }, { columns: ["name"] });
	expectTypeOf<Effect.Success<typeof partial>>().toEqualTypeOf<Row>();
	expectTypeOf<Effect.Services<typeof partial>>().toEqualTypeOf<Prefix>();
	const details = rows.update({ details: { name: "Published" }, id: 1 }, { columns: ["details"] });
	expectTypeOf<Effect.Services<typeof details>>().toEqualTypeOf<Prefix>();
	const voidResult = rows.updateVoid({ id: 1, name: "Published" }, { columns: ["name"] });
	expectTypeOf<Effect.Success<typeof voidResult>>().toEqualTypeOf<void>();
	expectTypeOf<Effect.Services<typeof voidResult>>().toEqualTypeOf<Prefix>();
	rows.update({ id: 1, updatedAt: DateTime.makeUnsafe(0) }, { columns: ["updatedAt"] });
	rows.update({ id: 1, note: "saved" }, { columns: ["note"] });
	// @ts-expect-error A selected optional field must be supplied.
	rows.update({ id: 1 }, { columns: ["note"] });
	// @ts-expect-error A full update still requires the full update shape.
	rows.update({ id: 1, name: "Published" });
	// @ts-expect-error Chosen-column writes require the id.
	rows.update({ name: "Published" }, { columns: ["name"] });
	// @ts-expect-error Selected values use the update field's decoded type.
	rows.update({ id: 1, name: 123 }, { columns: ["name"] });
	// @ts-expect-error Empty selections cannot form an update.
	rows.update(row, { columns: [] });
	// @ts-expect-error IDs cannot be assigned.
	rows.update(row, { columns: ["id"] });
	// @ts-expect-error Generated read-only fields cannot be assigned.
	rows.update(row, { columns: ["createdAt"] });
	// @ts-expect-error Unknown fields cannot be assigned.
	rows.update(row, { columns: ["missing"] });
	// @ts-expect-error Void writes require the selected value.
	rows.updateVoid({ id: 1 }, { columns: ["name"] });
	const owned = yield* makeRepository(Row, { ...options, idColumn: ["id", "owner"] });
	owned.update({ id: 1, name: "Published", owner: "alice" }, { columns: ["name"], onMissing: "fail" });
	// @ts-expect-error Composite updates require every key component.
	owned.update({ id: 1, name: "Published" }, { columns: ["name"] });
	// @ts-expect-error No component of a composite key can be assigned.
	owned.update(row, { columns: ["owner"] });
	const versioned = yield* makeRepository(VersionedRow, options);
	versioned.update({ ...row, version: 0 });
	versioned.updateVoid({ ...row, version: 0 });
	// @ts-expect-error A full update sets the time itself; another time is named in columns.
	versioned.update({ ...rest, updatedAt, version: 0 });
	versioned.update({ id: 1, name: "Published", version: 0 }, { columns: ["name"] });
	versioned.updateVoid({ id: 1, name: "Published", version: 0 }, { columns: ["name"] });
	// @ts-expect-error Chosen-column versioned writes require an expected version.
	versioned.update({ id: 1, name: "Published" }, { columns: ["name"] });
	// @ts-expect-error Version is a predicate, never an assignment.
	versioned.update({ ...row, version: 0 }, { columns: ["version"] });
});

expectTypeOf(program).toBeObject();

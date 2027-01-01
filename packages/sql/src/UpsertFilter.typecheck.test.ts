import { Context, Effect, type Option, Schema, SchemaGetter } from "effect";
import { Model } from "effect/schema";
import { expectTypeOf } from "vitest";
import { makeRepository } from "#test/makeRepository.ts";
import { Pull, revision } from "#test/pulls.ts";
import type { UpsertRow } from "#upsertResult.ts";

class Prefix extends Context.Service<Prefix, string>()("@shivaedev/sql/conditional/Prefix") {}
const Title = Schema.String.pipe(
	Schema.decodeTo(Schema.String, {
		decode: SchemaGetter.transform((value: string) => value),
		encode: SchemaGetter.transformEffect((value: string) => Effect.map(Prefix, (prefix) => prefix + value)),
	}),
);
class EncodedPull extends Model.Class<EncodedPull>("EncodedPull")({
	id: Schema.Int,
	title: Model.Field({ insert: Schema.String, select: Title, update: Schema.String }),
}) {}
const syncOptions = { updateColumns: ["title", "updatedAt"], updateWhere: { updatedAt: { lt: { excluded: "updatedAt" } } } } as const;
const program = Effect.gen(function* () {
	const options = { conflictColumns: ["id"], idColumn: "id", table: "pulls" } as const;
	const rows = yield* makeRepository(Pull, options);
	const saved = rows.upsert(revision(12), syncOptions);
	const many = rows.upsertMany([revision(12)], syncOptions);
	expectTypeOf<Effect.Success<typeof saved>>().toEqualTypeOf<Option.Option<UpsertRow<Pull>>>();
	expectTypeOf<Effect.Success<typeof many>>().toEqualTypeOf<UpsertRow<Pull>[]>();
	expectTypeOf<Effect.Services<typeof saved>>().toEqualTypeOf<never>();
	// @ts-expect-error Incoming references must name model fields.
	rows.upsert(revision(12), { updateColumns: ["title"], updateWhere: { updatedAt: { lt: { excluded: "missing" } } } });
	// @ts-expect-error Incoming references must have the compared column's type.
	rows.upsert(revision(12), { updateColumns: ["title"], updateWhere: { updatedAt: { lt: { excluded: "title" } } } });
	// @ts-expect-error Timestamp literals use the decoded UTC type.
	rows.upsertMany([revision(12)], { updateColumns: ["title"], updateWhere: { updatedAt: { lt: "2026-10-25" } } });
	// @ts-expect-error Conditions must name model fields.
	rows.upsert(revision(12), { updateColumns: ["title"], updateWhere: { missing: 1 } });
	// @ts-expect-error A range takes no list beside it.
	rows.upsert(revision(12), { updateColumns: ["title"], updateWhere: { id: { gt: 1, in: [1, 2] } } });
	const encoded = yield* makeRepository(EncodedPull, options);
	const written = encoded.upsert({ id: 1, title: "New" }, { updateColumns: ["title"], updateWhere: { title: "Old" } });
	expectTypeOf<Effect.Services<typeof written>>().toEqualTypeOf<Prefix>();
});
expectTypeOf(program).toExtend<Effect.Effect<void, never, unknown>>();

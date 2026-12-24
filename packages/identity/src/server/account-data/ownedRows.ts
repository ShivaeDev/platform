import { Effect, Schema, SchemaAST, Stream } from "effect";
import { SqlClient } from "effect/sql";
import type { OwnedModel } from "@shivaedev/sql/RepositoryModels.ts";
import { ownedTables } from "#server/account-data/ownedTables.ts";

// The host reports models with their types erased; the JSON variant's fields are the ones a client may already
// receive, so reading and encoding them needs no service. A server-only or encrypted field has no JSON variant and
// is never read.
type Exported = Schema.ConstraintCodec<unknown, unknown, never, never>;

function exportedSchemas({ model }: OwnedModel) {
	const json = model.json.ast;
	const properties: SchemaAST.PropertySignature[] = [];
	const fields: Record<string, Schema.Constraint> = {};
	for (const property of SchemaAST.isObjects(json) ? json.propertySignatures : []) {
		const field = typeof property.name === "string" ? model.fields[property.name] : undefined;
		if (typeof property.name === "string" && field !== undefined) {
			properties.push(property);
			fields[property.name] = field;
		}
	}
	return {
		columns: Object.keys(fields),
		json: Schema.make<Exported>(new SchemaAST.Objects(properties, [])),
		stored: Schema.make<Exported>(Schema.Struct(fields).ast),
	};
}

// A table may hold photos, so its rows leave the database one at a time, and only once somebody reads them.
export const ownedRows = Effect.fn("Identity.ownedRows")(function* (userId: string) {
	const sql = yield* SqlClient.SqlClient;
	const owned = [...(yield* ownedTables())].sort((left, right) => left.table.localeCompare(right.table));
	return owned.map((model) => {
		const { columns, json, stored } = exportedSchemas(model);
		const selected = sql.csv(columns.map((column) => sql`${sql(column)}`));
		const rows = sql`select ${selected} from ${sql(model.table)} where ${sql(model.owner.field)} = ${userId}`.stream.pipe(
			Stream.mapEffect((row) => Effect.flatMap(Schema.decodeUnknownEffect(stored)(row), Schema.encodeUnknownEffect(json))),
		);
		return { rows, table: model.table };
	});
});

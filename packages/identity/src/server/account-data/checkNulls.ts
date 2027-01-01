import { Effect, Schema } from "effect";
import { RepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";
import { sqlNameTransforms } from "@shivaedev/sql/sqlNameTransforms.ts";
import { foreignKeys } from "#server/account-data/foreignKeys.ts";
import { NullRefused } from "#server/account-data/NullRefused.ts";
import type { TableColumn } from "#server/account-data/UncoveredUserColumns.ts";

// The database would empty the column and every later read of the row would fail, for everybody who may see it.
export const checkNulls = Effect.fn("Identity.checkNulls")(function* (person: TableColumn) {
	const names = yield* sqlNameTransforms;
	const { all, owned } = yield* RepositoryModels;
	const models = yield* all;
	// An owner's row is deleted before its key could be emptied.
	const owners = new Set((yield* owned).map(({ owner, table }) => `${table}.${owner.column}`));
	const refusing = new Set(
		models.flatMap(({ model, table }) =>
			Object.entries(model.fields)
				.filter(([, field]) => Schema.isSchema(field) && !Schema.is(Schema.toEncoded(field))(null))
				.map(([field]) => `${table}.${names?.transformQueryNames?.(field) ?? field}`),
		),
	);
	const columns = (yield* foreignKeys())
		.filter(({ onDelete, target }) => onDelete === "n" && target.schema === person.schema && target.table === person.table)
		.filter(({ column, table }) => !owners.has(`${table}.${column}`))
		.filter(({ column, refusesNull, table }) => refusesNull || refusing.has(`${table}.${column}`))
		.map(({ column, table }) => `${table}.${column}`);
	if (columns.length > 0) {
		return yield* new NullRefused({ columns });
	}
});

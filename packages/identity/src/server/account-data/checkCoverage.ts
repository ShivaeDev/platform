import { Effect } from "effect";
import { type ForeignKeyColumn, foreignKeys } from "#server/account-data/foreignKeys.ts";
import { ownedTables } from "#server/account-data/ownedTables.ts";
import { type TableColumn, UncoveredUserColumns } from "#server/account-data/UncoveredUserColumns.ts";

const CASCADE = "c";
const SET_NULL = "n";

function key({ column, schema, table }: TableColumn) {
	return `${schema}.${table}.${column}`;
}

// The columns whose rows go when a person's rows are erased: the owners, and in a table with an owner of its own also a column that
// PostgreSQL deletes along with such a row, through several tables too. A table without an owner stays uncovered, because no copy of the
// person's data holds its rows.
const erasedColumns = Effect.fnUntraced(function* (keys: readonly ForeignKeyColumn[]) {
	const owned = yield* ownedTables();
	const relations = new Set(owned.map(({ relation }) => relation));
	const cascading = keys.filter(
		({ alwaysBinds, onDelete, schema, table }) => onDelete === CASCADE && alwaysBinds && relations.has(`${schema}.${table}`),
	);
	const erased = new Set(owned.map(({ ownerKey }) => ownerKey));
	for (const column of erased) {
		for (const foreignKey of cascading.filter(({ target }) => key(target) === column)) {
			erased.add(key(foreignKey));
		}
	}
	return erased;
});

// Identity's own tables are covered because the person's auth user row goes with the account and they reference it.
export const checkCoverage = Effect.fn("Identity.checkCoverage")(function* (reference: TableColumn, authTables: ReadonlySet<string>) {
	const keys = yield* foreignKeys();
	const erased = yield* erasedColumns(keys);
	const user = key(reference);
	const uncovered = new Map<string, TableColumn>();
	for (const foreignKey of keys) {
		const refersToPerson = key(foreignKey.target) === user || erased.has(key(foreignKey.target));
		const covered =
			erased.has(key(foreignKey))
			|| (foreignKey.onDelete === SET_NULL && foreignKey.canBeNull)
			|| (foreignKey.schema === reference.schema && authTables.has(foreignKey.table));
		if (refersToPerson && !covered) {
			uncovered.set(key(foreignKey), { column: foreignKey.column, schema: foreignKey.schema, table: foreignKey.table });
		}
	}
	if (uncovered.size > 0) {
		return yield* new UncoveredUserColumns({ columns: [...uncovered.values()] });
	}
});

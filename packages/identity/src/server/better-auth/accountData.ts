import { getAuthTables } from "better-auth/db";
import { Effect } from "effect";
import { checkCoverage } from "#server/account-data/checkCoverage.ts";
import { eraseOwnedRows } from "#server/account-data/eraseOwnedRows.ts";
import type { TableColumn } from "#server/account-data/UncoveredUserColumns.ts";
import type { AuthSchemaDeclaration } from "#server/better-auth/define.ts";
import { authTable } from "#server/better-auth/tables.ts";

export const AUTH_SCHEMA = "public";

export function accountData(auth: Pick<AuthSchemaDeclaration, "options">) {
	const user: TableColumn = { column: "id", schema: AUTH_SCHEMA, table: authTable(auth.options, "user").table };
	const check = checkCoverage(user, new Set(Object.values(getAuthTables(auth.options)).map(({ modelName }) => modelName)));
	return {
		check,
		eraseOwnedRows: Effect.fn("AccountData.eraseOwnedRows")(function* (userId: string) {
			yield* check;
			yield* eraseOwnedRows(userId);
		}),
	};
}

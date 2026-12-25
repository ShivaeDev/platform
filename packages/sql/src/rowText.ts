import * as PgTypes from "@effect/sql-pg/PgTypes";

// A row that a model encoded, as JSON for a file. JSON has no BigInt and its numbers lose digits beyond 2⁵³, so a BigInt becomes text.
export function rowText(row: unknown) {
	return JSON.stringify(row, (_key, encoded: unknown) => {
		const value = PgTypes.isParameter(encoded) ? encoded.value : encoded;
		return typeof value === "bigint" ? value.toString() : value;
	});
}

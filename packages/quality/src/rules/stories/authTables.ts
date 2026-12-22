import { TABLE } from "#rules/stories/sqlTables.ts";
import type { SqlText } from "#rules/stories/sqlText.ts";

const SIGNATURES = [
	["id", "email", "emailverified"],
	["id", "accountid", "providerid", "userid"],
	["id", "token", "expiresat", "userid"],
	["id", "identifier", "value", "expiresat"],
];
const CREATED = new RegExp(String.raw`\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?(${TABLE})\s*\(([^;]*)`, "giu");

function hasSignature(columns: string): boolean {
	const words = new Set(columns.replaceAll("_", "").toLowerCase().match(/\w+/gu));
	return SIGNATURES.some((signature) => signature.every((column) => words.has(column)));
}

export function authTables(queries: readonly SqlText[], owns: (query: SqlText) => boolean): ReadonlySet<string> {
	return new Set(
		queries.flatMap((query) =>
			[...query.text.matchAll(CREATED)].flatMap(([, name = "", columns = ""]) =>
				owns(query) || hasSignature(columns) ? [name.replaceAll('"', "")] : [],
			),
		),
	);
}

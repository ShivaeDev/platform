import { Effect } from "effect";
import type { RuleInputs } from "#rule.ts";
import { TABLE } from "#rules/stories/sqlTables.ts";
import type { SqlText } from "#rules/stories/sqlText.ts";

const MARKED = /\b(?<name>\w+)\s*[:=]\s*(?:[\w.]+\(\s*)*(?<mark>owner|sharedWith)\(/gu;
// Postgres stores a field under its own name or in snake case, so both spellings mean one column. A table that code names, such as ${sql(table)}, is left out, and so is a key that is the person's own id.
const SHAPED = new RegExp(String.raw`\b(?:create|alter)\s+table\s+(?:if\s+(?:not\s+)?exists\s+)?(?!\$)(?<table>${TABLE})(?<shape>[^;]*)`, "giu");

export function columnName(name: string): string {
	return name.replaceAll(/["_]/gu, "").toLowerCase();
}

// The migrations say which tables have a marked column, also for a table that shares its fields or has no repository.
export const whoseTables = Effect.fn("Stories.whoseTables")(function* (inputs: RuleInputs, queries: readonly SqlText[]) {
	const texts = yield* Effect.forEach(inputs.sources, ({ path }) => inputs.readText(path));
	const marks = new Map(
		texts
			.filter((text) => text?.includes("@shivaedev/sql/"))
			.flatMap((text = "") => [...text.matchAll(MARKED)].map(([, name = "", mark]) => [columnName(name), mark] as const)),
	);
	marks.delete("id");
	const tables = new Map<string, ReadonlySet<string>>();
	for (const [, name = "", shape = ""] of queries.flatMap(({ text }) => [...text.matchAll(SHAPED)])) {
		const table = name.replaceAll('"', "");
		const columns = (shape.match(/\w+/gu) ?? []).filter((word) => marks.has(columnName(word)));
		tables.set(table, new Set([...(tables.get(table) ?? []), ...columns]));
	}
	return { hasOwner: (column: string) => marks.get(columnName(column)) === "owner", tables };
});

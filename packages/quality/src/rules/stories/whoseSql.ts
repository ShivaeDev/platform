import { Effect } from "effect";
import { isMigrationFile } from "#naming/isMigrationFile.ts";
import { defineRule } from "#rule.ts";
import { sqlTables } from "#rules/stories/sqlTables.ts";
import { sqlTexts } from "#rules/stories/sqlText.ts";
import { columnName, whoseTables } from "#rules/stories/whoseTables.ts";

const ANYONE = /\$\{anyone\}/u;
const TEST_CODE = /(?:^|\/)test-support\/|\.(?:spec|test)\.ts$/u;
const WHOLE = /^\s*(?:select|with|insert|update|delete)\b/iu;
const WRITTEN = /\binsert\s+into\s+[\w"]+|\bset\b[\s\S]*?(?=\bwhere\b|\bfrom\b|$)/giu;
// owner_id = ${ownerId}, owner_id in (${ids}), sql.in("owner_id", ids), ${id} in (owner_id, coach_id)
const COMPARED =
	/(?<before>[\w"]+)\s*(?:=|\bin\b)\s*(?:any\s*)?\(?\s*\$\{|\.in\(\s*["'](?:\w+\.)?(?<listed>\w+)|\}\s*(?:=|in\s*\()\s*(?<after>[\w".,\s]+)/giu;

function comparedColumns(text: string): ReadonlySet<string> {
	return new Set(
		[...text.matchAll(COMPARED)].flatMap(([, before, listed, after]) => (before ?? listed ?? after ?? "").split(/[\s,.]+/u).map(columnName)),
	);
}

function messageFor(table: string, owners: readonly string[], others: readonly string[]): string {
	const wheres = [
		...owners.map((column) => `\`${column} = \${...}\` with the signed-in person's id`),
		...others.map((column) => `\`${column} = \${...}\` after you checked that this person belongs there`),
	];
	return `Reaches anybody's ${table}. Add to its where ${wheres.join(", or ")}. Only a job, an admin page or a secret link writes \`\${anyone}\` there, from @shivaedev/sql/anyone.ts.`;
}

export const whoseSql = defineRule({
	check: (inputs) =>
		Effect.gen(function* () {
			const queries = yield* sqlTexts(inputs);
			const { hasOwner, tables } = yield* whoseTables(inputs, queries);
			return queries
				.filter(({ file, text }) => WHOLE.test(text) && !(isMigrationFile(file) || TEST_CODE.test(file) || ANYONE.test(text)))
				.flatMap(({ file, line, text }) => {
					const read = text.replaceAll(WRITTEN, " ");
					const whose = sqlTables(read).flatMap((table) => [...(tables.get(table) ?? [])].map((column) => ({ column, table })));
					const [first] = whose.filter(({ column }) => hasOwner(column)).concat(whose);
					const accepted = whose.map(({ column }) => columnName(column));
					const named = comparedColumns(read);
					if (first === undefined || accepted.some((column) => named.has(column))) {
						return [];
					}
					const columns = [...(tables.get(first.table) ?? [])];
					const others = columns.filter((column) => !hasOwner(column));
					return [{ file, line, message: messageFor(first.table, columns.filter(hasOwner), others) }];
				});
		}),
	description: "SQL on a table whose rows belong to somebody says whose rows it touches.",
	id: "boundaries/whose-sql",
});

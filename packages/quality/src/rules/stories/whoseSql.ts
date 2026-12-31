import { Effect } from "effect";
import { isMigrationFile } from "#naming/isMigrationFile.ts";
import { defineRule } from "#rule.ts";
import { sqlTables } from "#rules/stories/sqlTables.ts";
import { sqlTexts } from "#rules/stories/sqlText.ts";
import { columnName, whoseTables } from "#rules/stories/whoseTables.ts";

const ANYONE = /\$\{anyone\}/u;
const TEST_CODE = /(?:^|\/)test-support\/|\.(?:spec|test)\.ts$/u;
const WHOLE = /^[\s(]*(?:select|with|insert|update|delete)\b/iu;
const WRITTEN = /\binsert\s+into\s+[\w"]+|\bset\b[\s\S]*?(?=\bwhere\b|\bfrom\b|$)/giu;
// What compares without narrowing the rows: user_id = ${me} as mine, count(*) filter (where user_id = ${me}), order by user_id = ${me}. The on of a left join is another: every row before it stays.
const SHOWN = /[\w".]+\s*=\s*\$\{[^}]*\}(?:::\w+)?\)*\s+as\b|\bfilter\s*\([^()]*\)|\border\s+by\b[^)]*/giu;
// owner_id = ${ownerId}, owner_id in (${ids}), (id, owner_id) = (${id}, ${ownerId}), sql.in("owner_id", ids), ${id} in (owner_id, coach_id)
const COMPARED =
	/(?:(?<before>[\w"]+)(?:::\w+)?|\((?<pair>[\w".,\s]+)\))\s*(?:=|\bin\b|\bis\s+not\s+distinct\s+from\b)\s*(?:any\s*)?[\s(]*\$\{|\.in\(\s*["'](?:\w+\.)?(?<listed>\w+)|\}(?:::\w+)?\s*(?:=|in\s*\()\s*(?<after>[\w".,\s]+)/giu;

const UPSERT = /^\s*insert\s+into\s+(?<table>[\w"]+)[\s\S]*?\bon\s+conflict\s*\((?<keys>[\w",\s]+)\)\s*do\s+update\b(?<action>[\s\S]*)/iu;
const LEFT_JOINED =
	/\bleft\s+(?:outer\s+)?join\b[\s\S]*?(?=\b(?:left|right|full|inner|cross|join|where|group|order|having|union|limit|for)\b(?!\s*\()|$)/giu;

function comparedColumns(text: string): ReadonlySet<string> {
	return new Set(
		[...text.matchAll(COMPARED)].flatMap(([, before, pair, listed, after]) =>
			(before ?? pair ?? listed ?? after ?? "").split(/[\s,.]+/u).map(columnName),
		),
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
			function unnamed(read: string) {
				const whose = sqlTables(read).flatMap((table) => [...(tables.get(table) ?? [])].map((column) => ({ column, table })));
				const named = comparedColumns(read);
				return whose.some(({ column }) => named.has(columnName(column))) ? undefined : (whose.find(({ column }) => hasOwner(column)) ?? whose[0]);
			}
			function takenOver(text: string) {
				const [, name = "", keys = "", action = ""] = UPSERT.exec(text) ?? [];
				const table = name.replaceAll('"', "");
				const named = new Set([keys, ...action.split(/\bwhere\b/iu).slice(1)].flatMap((part) => part.split(/[^\w"]+/u)).map(columnName));
				const columns = [...(tables.get(table) ?? [])];
				const [column] = columns.some((each) => named.has(columnName(each))) ? [] : columns;
				return column === undefined ? undefined : { column, table };
			}
			return queries
				.filter(({ file, text }) => WHOLE.test(text) && !(isMigrationFile(file) || TEST_CODE.test(file) || ANYONE.test(text)))
				.flatMap(({ file, line, text }) => {
					const whole = text.replaceAll(WRITTEN, " ").replaceAll(SHOWN, " ");
					const first = unnamed(whole.replaceAll(LEFT_JOINED, " ")) ?? unnamed(whole) ?? takenOver(text);
					if (first === undefined) {
						return [];
					}
					const columns = [...(tables.get(first.table) ?? [])];
					const owners = columns.filter(hasOwner);
					return [{ file, line, message: messageFor(first.table, owners, owners.length === 0 ? columns : []) }];
				});
		}),
	description: "SQL on a table whose rows belong to somebody says whose rows it touches.",
	id: "boundaries/whose-sql",
});

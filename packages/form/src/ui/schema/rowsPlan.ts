import { identity, Schema, SchemaAST } from "effect";
import { limitOf, uniqueOf } from "#ui/schema/checks.ts";
import type { Kind, Plan, Read } from "#ui/schema/Plan.ts";
import { rowsReader } from "#ui/schema/reader.ts";
import { holdsTable, outward } from "#ui/schema/records.ts";
import { itemsIn } from "#ui/schema/valuesIn.ts";
import { accepts } from "#ui/state/accepts.ts";

function readsOutward(asSent: (row: unknown) => unknown, read: Read): Read {
	return (held) => {
		const result = read(Array.isArray(held) ? held.map(asSent) : held);
		return "value" in result && Array.isArray(held) ? { value: held } : result;
	};
}

export function rowsPlan(ast: SchemaAST.AST, only: SchemaAST.AST, row: Plan | undefined): Kind | undefined {
	const check = accepts(Schema.make(only));
	const asSent = row && holdsTable(row) ? (each: unknown) => outward(row, each) : identity;
	return row?.kind === "cases" || row?.kind === "group"
		? {
				accepts: (held) => check(itemsIn(held).map(asSent)),
				ast,
				kind: "rows",
				least: Number(limitOf(only, "minLength") ?? limitOf(only, "minimum") ?? (SchemaAST.isArrays(only) ? only.elements.length : 0)),
				most: Number(limitOf(only, "maxLength") ?? limitOf(only, "maximum") ?? Number.POSITIVE_INFINITY),
				read: readsOutward(asSent, rowsReader(SchemaAST.toType(only))),
				row,
				table: undefined,
				unique: uniqueOf(only).map(({ by, words }) => ({ by: (each) => by(asSent(each)), words })),
			}
		: undefined;
}

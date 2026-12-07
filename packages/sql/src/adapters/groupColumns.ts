import type { Schema } from "effect";
import { Predicate, SchemaAST } from "effect";
import type { SqlNameTransforms } from "#clientOptions.ts";

interface Column {
	readonly column: string;
	readonly key: string;
	readonly member: PropertyKey | undefined;
}

export function groupColumns(fields: Schema.Struct.Fields, keys: readonly string[] = Object.keys(fields)): Column[] {
	return keys.flatMap<Column>((key) => {
		const ast = fields[key]?.ast;
		const prefix = ast?.annotations?.["@shivaedev/sql/groupPrefix"];
		return typeof prefix === "string" && ast !== undefined && SchemaAST.isObjects(ast)
			? ast.propertySignatures.map((field) => ({ column: `${prefix}${String(field.name)}`, key, member: field.name }))
			: [{ column: key, key, member: undefined }];
	});
}

export function rowMapping(fields: Schema.Struct.Fields, names?: SqlNameTransforms) {
	const columns = groupColumns(fields);
	function returnedName(column: string) {
		return names?.transformResultNames?.(names.transformQueryNames?.(column) ?? column) ?? column;
	}
	const seen = new Set<string>();
	for (const { column } of columns) {
		if (seen.has(column)) {
			throw new Error(`Duplicate grouped column: ${column}`);
		}
		seen.add(column);
	}
	return {
		expand: (row: Readonly<Record<string, unknown>>) => {
			const expanded: Record<string, unknown> = { ...row };
			const folded = new Set<string>();
			for (const { key, member, column } of columns) {
				if (!(member !== undefined && Object.hasOwn(row, returnedName(column)))) {
					continue;
				}
				const held = expanded[key];
				expanded[key] = { ...(typeof held === "object" && held !== null ? held : {}), [member]: row[returnedName(column)] };
				folded.add(returnedName(column));
			}
			return Object.fromEntries(Object.entries(expanded).filter(([name]) => !folded.has(name)));
		},
		flatten: (row: unknown) => {
			if (!Predicate.isObject(row)) {
				return {};
			}
			const grouped = new Set(columns.flatMap(({ key, member }) => (member === undefined ? [] : [key])));
			const flat: Record<string, unknown> = Object.fromEntries(Object.entries(row).filter(([name]) => !grouped.has(name)));
			for (const { key, member, column } of columns) {
				if (member === undefined) {
					continue;
				}
				const value = row[key];
				if (Predicate.isObject(value) && Object.hasOwn(value, member)) {
					flat[column] = Reflect.get(value, member);
				}
			}
			return flat;
		},
	};
}

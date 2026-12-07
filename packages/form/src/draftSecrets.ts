import type { SchemaAST } from "effect";
import { isRedacted, memberAt } from "#redactedSchema.ts";

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

// The walk follows only the structs and arrays the schema declares, as memberAt does, so opaque values such as Schema.Unknown pass through untouched.
function omitRedacted(ast: SchemaAST.AST | undefined, value: unknown): unknown {
	if (ast?._tag === "Arrays" && Array.isArray(value)) {
		return value.map((item, index) => (isRedacted(memberAt(ast, [index])) ? undefined : omitRedacted(memberAt(ast, [index]), item)));
	}
	if (ast?._tag !== "Objects" || !isRecord(value)) {
		return value;
	}
	return Object.fromEntries(
		Object.entries(value)
			.filter(([name]) => !isRedacted(memberAt(ast, [name])))
			.map(([name, item]) => [name, omitRedacted(memberAt(ast, [name]), item)]),
	);
}

function restoreRedacted(ast: SchemaAST.AST | undefined, value: unknown, initial: unknown): unknown {
	if (isRedacted(ast)) {
		return initial;
	}
	if (ast?._tag === "Arrays" && Array.isArray(value)) {
		return value.map((item, index) => restoreRedacted(memberAt(ast, [index]), item, Array.isArray(initial) ? initial[index] : undefined));
	}
	if (ast?._tag !== "Objects" || !isRecord(value)) {
		return value;
	}
	const initialRecord = isRecord(initial) ? initial : {};
	return Object.fromEntries([
		...Object.entries(value)
			.filter(([name]) => !isRedacted(memberAt(ast, [name])))
			.map(([name, item]) => [name, restoreRedacted(memberAt(ast, [name]), item, initialRecord[name])]),
		...Object.entries(initialRecord).filter(([name]) => isRedacted(memberAt(ast, [name]))),
	]);
}

// A stored draft would hold a Redacted field only as its "<redacted>" placeholder, so drafts leave every Redacted field out, at any depth, and restore each to its initial value.
export function draftSecrets(schema: { readonly ast: SchemaAST.AST }, initialValues: unknown) {
	return {
		edited: (names: readonly string[]) => names.filter((name) => !isRedacted(memberAt(schema.ast, [name]))),
		omit: (values: unknown) => omitRedacted(schema.ast, values),
		restore: (values: unknown) => restoreRedacted(schema.ast, values, initialValues),
	};
}

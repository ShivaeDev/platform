import { Predicate, type SchemaAST } from "effect";
import { isSensitiveKey } from "@shivaedev/errors/sensitive.ts";
import { isRedacted, memberAt } from "#redactedSchema.ts";

type Values = Readonly<Record<string, unknown>>;

function isRecord(value: unknown): value is Values {
	const prototype: unknown = Predicate.isObject(value) ? Object.getPrototypeOf(value) : undefined;
	return prototype === Object.prototype || prototype === null;
}

function isSecret(ast: SchemaAST.AST | undefined, name: string) {
	return isSensitiveKey(name) || isRedacted(memberAt(ast, [name]));
}

function omitSecrets(ast: SchemaAST.AST | undefined, value: unknown): unknown {
	if (Array.isArray(value)) {
		return value.map((item, index) => (isRedacted(memberAt(ast, [index])) ? undefined : omitSecrets(memberAt(ast, [index]), item)));
	}
	if (!isRecord(value)) {
		return value;
	}
	return Object.fromEntries(
		Object.entries(value)
			.filter(([name]) => !isSecret(ast, name))
			.map(([name, item]) => [name, omitSecrets(memberAt(ast, [name]), item)]),
	);
}

function restoreSecrets(ast: SchemaAST.AST | undefined, value: unknown, initial: unknown): unknown {
	if (isRedacted(ast)) {
		return initial;
	}
	if (Array.isArray(value)) {
		return value.map((item, index) => restoreSecrets(memberAt(ast, [index]), item, Array.isArray(initial) ? initial[index] : undefined));
	}
	if (!isRecord(value)) {
		return value;
	}
	const initialRecord = isRecord(initial) ? initial : {};
	return Object.fromEntries([
		...Object.entries(value)
			.filter(([name]) => !isSecret(ast, name))
			.map(([name, item]) => [name, restoreSecrets(memberAt(ast, [name]), item, initialRecord[name])]),
		...Object.entries(initialRecord).filter(([name]) => isSecret(ast, name)),
	]);
}

// A draft leaves out every Redacted field and every field that the log would mask by its name, so a password is never stored in an app that forgot Redacted.
export function draftSecrets(schema: { readonly ast: SchemaAST.AST }, initialValues: unknown) {
	return {
		edited: (names: readonly string[]) => names.filter((name) => !isSecret(schema.ast, name)),
		omit: (values: unknown) => omitSecrets(schema.ast, values),
		restore: (values: unknown) => restoreSecrets(schema.ast, values, initialValues),
	};
}

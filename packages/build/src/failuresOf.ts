import { SymbolFlags, type Type, TypeFlags } from "@typescript/native/sync";
import type { Failure } from "#facts.ts";
import { declaredClass, isSchemaClass, type TypeReading } from "#typeReading.ts";

function failureOf(reading: TypeReading, member: Type): Failure | undefined {
	if (member.flags & TypeFlags.Never) {
		return undefined;
	}
	if (member.getProperty("isRetryable") !== undefined) {
		return { kind: "retryable" };
	}
	const text = reading.checker.typeToString(member);
	const missing = reading.missingImport(member);
	if (missing !== undefined) {
		return { kind: "unresolved", missing, text };
	}
	const tagProperty = member.getProperty("_tag");
	const tag = tagProperty === undefined ? undefined : reading.checker.getTypeOfSymbol(tagProperty);
	if (tag === undefined || !tag.isStringLiteralType()) {
		return { kind: "untagged", text };
	}
	// Object.assign(new NoteChanged(...), { cause }) raises a NoteChanged whose type is an intersection.
	const parts = member.isIntersectionType() ? member.getTypes() : [member];
	const symbol = parts.map((part) => part.getSymbol()).find((candidate) => candidate !== undefined && candidate.flags & SymbolFlags.Class);
	const declared = symbol === undefined ? undefined : declaredClass(reading, symbol);
	if (symbol === undefined || declared?.exportName === undefined) {
		return { kind: "unexported", tag: tag.value, text };
	}
	return { declared, kind: "class", schema: isSchemaClass(reading, symbol), tag: tag.value };
}

// A rejection is the class run raises, so each failure keeps the declaration it came from, never just its shape.
export function failuresOf(reading: TypeReading, errors: readonly Type[]): readonly Failure[] {
	return errors.flatMap((error) => (error.isUnionType() ? error.getTypes() : [error])).flatMap((member) => failureOf(reading, member) ?? []);
}

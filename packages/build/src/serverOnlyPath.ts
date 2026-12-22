import { type Checker, type Type, TypeFlags } from "@typescript/native/sync";
import { declaredIn, typeArguments } from "#typeReading.ts";

export function isRedacted(type: Type): boolean {
	return type.getSymbol()?.name === "Redacted" && declaredIn(type, "Redacted");
}

// A Schema class travels by name, so the wire never reads its fields; this finds a Redacted among them, at any depth.
export function redactedPath(checker: Checker, type: Type, path: string, seen: ReadonlySet<Type> = new Set()): string | undefined {
	if (seen.has(type)) {
		return undefined;
	}
	const within = new Set([...seen, type]);
	if (isRedacted(type)) {
		return path;
	}
	if (type.isUnionType() || type.isIntersectionType()) {
		return type
			.getTypes()
			.map((member) => redactedPath(checker, member, path, within))
			.find((found) => found !== undefined);
	}
	if (!(type.flags & TypeFlags.Object)) {
		return undefined;
	}
	if (checker.isArrayType(type) || checker.isTupleType(type)) {
		const label = checker.isArrayType(type) ? () => "[number]" : (index: number) => `[${index}]`;
		return typeArguments(checker, type)
			.map((element, index) => redactedPath(checker, element, `${path}${label(index)}`, within))
			.find((found) => found !== undefined);
	}
	const fields = checker
		.getPropertiesOfType(type)
		.filter((property) => !property.name.startsWith("__@"))
		.map((property) => [property.name, checker.getTypeOfSymbol(property)] as const)
		.filter(([, field]) => field.getCallSignatures().length === 0);
	const indexes = checker.getIndexInfosOfType(type).map((index) => [`[${checker.typeToString(index.keyType)}]`, index.valueType] as const);
	return [...fields.map(([name, field]) => [`.${name}`, field] as const), ...indexes]
		.map(([step, field]) => redactedPath(checker, field, `${path}${step}`, within))
		.find((found) => found !== undefined);
}

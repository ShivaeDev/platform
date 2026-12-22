import { ElementFlags, SymbolFlags, type TupleTypeReference, type Type, TypeFlags } from "@typescript/native/sync";
import { exportedForm, isBranded } from "#brandForm.ts";
import type { Primitive, WireForm } from "#facts.ts";
import { classForm, objectForm } from "#objectForm.ts";
import { isRedacted } from "#serverOnlyPath.ts";
import { declaredIn, isLibraryType, literalOf, type TypeReading, typeArguments } from "#typeReading.ts";
import { unionForm } from "#unionForm.ts";

const PRIMITIVES: readonly (readonly [TypeFlags, Primitive])[] = [
	[TypeFlags.String, "String"],
	[TypeFlags.Number, "Number"],
	[TypeFlags.Boolean, "Boolean"],
	[TypeFlags.BigInt, "BigInt"],
	[TypeFlags.Null, "Null"],
	[TypeFlags.Void, "Void"],
	[TypeFlags.Undefined, "Undefined"],
];

const UNMAPPED: readonly (readonly [TypeFlags, string])[] = [
	[TypeFlags.Any, "decode the value with a schema, or give it a type"],
	[TypeFlags.Unknown, "decode the value with a schema, or give it a type"],
	[TypeFlags.Never, "return a value, or nothing"],
	[TypeFlags.EnumLike, "return string or number literals instead of an enum"],
	[TypeFlags.ESSymbolLike, "return a string instead of a symbol"],
	[TypeFlags.TypeParameter | TypeFlags.Index | TypeFlags.IndexedAccess | TypeFlags.Conditional, "give run's return a concrete type"],
	[TypeFlags.NonPrimitive, "return a type with known properties"],
];

function arrayForm(reading: TypeReading, type: Type, path: string, seen: ReadonlySet<Type>): WireForm | undefined {
	const [element] = typeArguments(reading.checker, type);
	const item = element === undefined ? undefined : wireForm(reading, element, `${path}[number]`, seen);
	return item === undefined ? undefined : { form: "array", item, mutable: type.getSymbol()?.name === "Array" };
}

function tupleForm(reading: TypeReading, type: TupleTypeReference, path: string, seen: ReadonlySet<Type>): WireForm | undefined {
	const target = type.getTarget();
	if (target.elementFlags.some((flags) => flags !== ElementFlags.Required)) {
		return reading.refuse(type, path, "use an array, or a tuple of required elements");
	}
	const elements = reading.checker
		.getTypeArguments(type)
		.slice(0, target.elementFlags.length)
		.map((element, index) => wireForm(reading, element, `${path}[${index}]`, seen));
	return elements.every((element) => element !== undefined) ? { elements, form: "tuple", mutable: !target.readonly } : undefined;
}

function objectTypeForm(reading: TypeReading, type: Type, path: string, seen: ReadonlySet<Type>): WireForm | undefined {
	if (isRedacted(type)) {
		return reading.refuseServerOnly(path);
	}
	if (isLibraryType(reading, type, "Date")) {
		return { form: "primitive", primitive: "Date" };
	}
	if (declaredIn(type, "DateTime") && type.getSymbol()?.name === "Utc") {
		return { form: "primitive", primitive: "DateTimeUtc" };
	}
	if (declaredIn(type, "Schema") && type.getSymbol()?.name === "JsonObject") {
		return { form: "primitive", primitive: "JsonObject" };
	}
	// Effect exports no schema named JsonArray; an array of Json is the same values.
	if (declaredIn(type, "Schema") && type.getSymbol()?.name === "JsonArray") {
		return { form: "array", item: { form: "primitive", primitive: "Json" }, mutable: false };
	}
	if (type.isTupleType()) {
		return tupleForm(reading, type, path, seen);
	}
	if (reading.checker.isArrayType(type)) {
		return arrayForm(reading, type, path, seen);
	}
	const symbol = type.getSymbol();
	if (symbol !== undefined && symbol.flags & SymbolFlags.Class) {
		return classForm(reading, type, symbol, path);
	}
	return objectForm(reading, type, path, (property, propertyPath) => wireForm(reading, property, propertyPath, seen));
}

// The schema whose Type is exactly this type, or undefined after refusing it: the wire never carries a looser form.
export function wireForm(reading: TypeReading, type: Type, path: string, seen: ReadonlySet<Type> = new Set()): WireForm | undefined {
	if (seen.has(type)) {
		return reading.refuse(type, path, "return a type that does not contain itself");
	}
	const missing = reading.missingImport(type);
	if (missing !== undefined) {
		return reading.refuseUnresolved(type, path, missing);
	}
	const within = new Set([...seen, type]);
	const primitive = PRIMITIVES.find(([flags]) => type.flags & flags);
	if (primitive !== undefined) {
		return { form: "primitive", primitive: primitive[1] };
	}
	if (type.flags & (TypeFlags.TemplateLiteral | TypeFlags.StringMapping)) {
		return exportedForm(reading, type, [type], path);
	}
	const unmapped = UNMAPPED.find(([flags]) => type.flags & flags);
	if (unmapped !== undefined) {
		return reading.refuse(type, path, unmapped[1]);
	}
	const literal = literalOf(type);
	if (literal !== undefined) {
		return { form: "literals", values: [literal] };
	}
	if (type.isUnionType()) {
		return unionForm(reading, type, type.getTypes(), path, (member, memberPath) => wireForm(reading, member, memberPath, within));
	}
	if (isBranded(type)) {
		return exportedForm(reading, type, [type], path);
	}
	if (type.flags & TypeFlags.Object || type.isIntersectionType()) {
		return objectTypeForm(reading, type, path, within);
	}
	return reading.refuse(type, path, "return plain data");
}

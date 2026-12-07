import ts from "typescript";
import { declaredIn, literalOf, type TypeReading } from "#typeReading.ts";

const JSON_MEMBERS = ["JsonArray", "JsonObject", "Number", "String", "false", "null", "true"];

function jsonMember(reading: TypeReading, member: ts.Type): string | undefined {
	if (member.flags & ts.TypeFlags.Null) {
		return "null";
	}
	if (member.flags & (ts.TypeFlags.String | ts.TypeFlags.Number)) {
		return member.flags & ts.TypeFlags.String ? "String" : "Number";
	}
	if (member.flags & ts.TypeFlags.BooleanLiteral) {
		return String(literalOf(reading.checker, member));
	}
	const name = member.getSymbol()?.name;
	return (name === "JsonArray" || name === "JsonObject") && declaredIn(member, "Schema") ? name : undefined;
}

// Effect's Json, also when an optional property's undefined is taken off it and it is no longer the alias.
export function isJson(reading: TypeReading, members: readonly ts.Type[]): boolean {
	const names = members.map((member) => jsonMember(reading, member));
	return names.length === JSON_MEMBERS.length && JSON_MEMBERS.every((name) => names.includes(name));
}

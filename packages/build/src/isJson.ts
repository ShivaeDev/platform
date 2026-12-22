import { type Type, TypeFlags } from "@typescript/native/sync";
import { declaredIn, literalOf } from "#typeReading.ts";

const JSON_MEMBERS = ["JsonArray", "JsonObject", "Number", "String", "false", "null", "true"];

function jsonMember(member: Type): string | undefined {
	if (member.flags & TypeFlags.Null) {
		return "null";
	}
	if (member.flags & (TypeFlags.String | TypeFlags.Number)) {
		return member.flags & TypeFlags.String ? "String" : "Number";
	}
	if (member.flags & TypeFlags.BooleanLiteral) {
		return String(literalOf(member));
	}
	const name = member.getSymbol()?.name;
	return (name === "JsonArray" || name === "JsonObject") && declaredIn(member, "Schema") ? name : undefined;
}

// Effect's Json, also when an optional property's undefined is taken off it and it is no longer the alias.
export function isJson(members: readonly Type[]): boolean {
	const names = members.map((member) => jsonMember(member));
	return names.length === JSON_MEMBERS.length && JSON_MEMBERS.every((name) => names.includes(name));
}

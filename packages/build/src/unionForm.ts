import { SymbolFlags, type Type, TypeFlags } from "@typescript/native/sync";
import { exportedForm, isBranded } from "#brandForm.ts";
import { byText } from "#byText.ts";
import type { Literal, WireForm } from "#facts.ts";
import { isJson } from "#isJson.ts";
import { declaredIn, literalOf, type TypeReading } from "#typeReading.ts";

type Read = (type: Type, path: string) => WireForm | undefined;

const MIXED = "return string, number or boolean literals, string or number with boolean, or objects told apart by one literal field such as _tag";

function discriminant(reading: TypeReading, members: readonly Type[]): string | undefined {
	const [first] = members;
	const candidates = first === undefined ? [] : reading.checker.getPropertiesOfType(first).map((property) => property.name);
	return candidates.sort().find((name) => {
		const values = members.map((member) => {
			const property = member.getProperty(name);
			return property === undefined || property.flags & SymbolFlags.Optional ? undefined : literalOf(reading.checker.getTypeOfSymbol(property));
		});
		return values.every((value) => value !== undefined) && new Set(values).size === values.length;
	});
}

function byValue(left: Literal, right: Literal): number {
	return byText(String(left), String(right));
}

function discriminated(reading: TypeReading, members: readonly Type[], tag: string, path: string, read: Read): WireForm | undefined {
	function tagOf(member: Type) {
		const property = member.getProperty(tag);
		return (property === undefined ? undefined : literalOf(reading.checker.getTypeOfSymbol(property))) ?? "";
	}
	const forms = [...members]
		.sort((left, right) => byValue(tagOf(left), tagOf(right)))
		.map((member) => read(member, `${path}<${tag}: ${tagOf(member)}>`));
	return forms.every((form) => form !== undefined) ? { form: "union", members: forms } : undefined;
}

function optionValue(reading: TypeReading, members: readonly Type[]): Type | undefined {
	const some = members.find((member) => member.getSymbol()?.name === "Some" && declaredIn(member, "Option"));
	const none = members.find((member) => member.getSymbol()?.name === "None" && declaredIn(member, "Option"));
	const value = some?.getProperty("value");
	return none === undefined || value === undefined ? undefined : reading.checker.getTypeOfSymbol(value);
}

function primitiveUnion(reading: TypeReading, type: Type, members: readonly Type[], path: string): WireForm | undefined {
	const booleans = members.filter((member) => member.flags & TypeFlags.BooleanLiteral);
	const others = members.filter((member) => !(member.flags & TypeFlags.BooleanLiteral));
	const [other] = others;
	if (others.some((member) => member.flags & (TypeFlags.BigInt | TypeFlags.Number)) && others.some((member) => member.flags & TypeFlags.String)) {
		return reading.refuse(
			type,
			path,
			"return string or number, alone or with boolean, since a NaN or infinite number and a bigint travel as strings and a union with string cannot tell them apart",
		);
	}
	if (other === undefined || others.length > 1 || !(other.flags & (TypeFlags.String | TypeFlags.Number)) || booleans.length === 0) {
		return reading.refuse(type, path, MIXED);
	}
	const values = booleans.map((member) => literalOf(member) ?? false);
	return {
		form: "union",
		members: [
			{ form: "primitive", primitive: other.flags & TypeFlags.String ? "String" : "Number" },
			values.length === 2 ? { form: "primitive", primitive: "Boolean" } : { form: "literals", values },
		],
	};
}

function withoutNull(reading: TypeReading, type: Type, all: readonly Type[], path: string, read: Read): WireForm | undefined {
	const members = all.filter((member) => !(member.flags & TypeFlags.Null));
	const [only] = members;
	if (members.length === 1 && only !== undefined && only.flags & (TypeFlags.Undefined | TypeFlags.Void)) {
		return reading.refuse(type, path, "return either null or undefined, since the wire carries both as one");
	}
	const booleans = members.filter((member) => member.flags & TypeFlags.BooleanLiteral);
	const optionInner = optionValue(reading, members);
	if (optionInner !== undefined && members.length === 2) {
		const inner = read(optionInner, `${path}<Some>`);
		return inner === undefined ? undefined : { form: "option", inner };
	}
	if (booleans.length === 2 && members.length === 2) {
		return { form: "primitive", primitive: "Boolean" };
	}
	if (members.length === 1 && only !== undefined) {
		return read(only, path);
	}
	if (members.some((member) => member.flags & TypeFlags.Undefined)) {
		return reading.refuse(type, path, "return null instead of undefined, or make the property optional");
	}
	return severalMembers(reading, type, members, path, read);
}

function severalMembers(reading: TypeReading, type: Type, members: readonly Type[], path: string, read: Read): WireForm | undefined {
	if (members.some((member) => member.flags & (TypeFlags.TemplateLiteral | TypeFlags.StringMapping) || isBranded(member))) {
		return exportedForm(reading, type, members, path);
	}
	const values = members.map((member) => literalOf(member));
	if (values.every((value) => value !== undefined)) {
		return { form: "literals", values: values.sort(byValue) };
	}
	const primitives = members.every((member) => member.flags & (TypeFlags.String | TypeFlags.Number | TypeFlags.BigInt | TypeFlags.BooleanLiteral));
	if (primitives) {
		return primitiveUnion(reading, type, members, path);
	}
	const objects = members.every(
		(member) => member.flags & TypeFlags.Object && !reading.checker.isArrayType(member) && !reading.checker.isTupleType(member),
	);
	const tag = objects ? discriminant(reading, members) : undefined;
	if (tag !== undefined) {
		return discriminated(reading, members, tag, path, read);
	}
	return reading.refuse(type, path, MIXED);
}

// The members are the union's own, or an optional property's without the undefined its optionality adds.
export function unionForm(reading: TypeReading, type: Type, members: readonly Type[], path: string, read: Read): WireForm | undefined {
	const [value] = type.getAliasTypeArguments() ?? [];
	if (value !== undefined && type.getAliasSymbol()?.name === "Option" && declaredIn(type, "Option")) {
		const inner = read(value, `${path}<Some>`);
		return inner === undefined ? undefined : { form: "option", inner };
	}
	if (isJson(members)) {
		return { form: "primitive", primitive: "Json" };
	}
	const inner = withoutNull(reading, type, members, path, read);
	const nullable = members.some((member) => member.flags & TypeFlags.Null);
	return inner === undefined || !nullable ? inner : { form: "nullOr", inner };
}

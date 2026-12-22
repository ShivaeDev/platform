import { isMappedTypeNode } from "@typescript/native/ast";
import { type Type, TypeFlags } from "@typescript/native/sync";
import { byText } from "#byText.ts";
import type { WireForm } from "#facts.ts";
import { declarationsOf, declaredIn, isLibrarySymbol, type TypeReading, typeArguments } from "#typeReading.ts";

function isBrand(type: Type): boolean {
	return type.getSymbol()?.name === "Brand" && declaredIn(type, "Brand");
}

export function isBranded(type: Type): boolean {
	return isBrand(type) || (type.isIntersectionType() && type.getTypes().some((member) => isBrand(member) || !(member.flags & TypeFlags.Object)));
}

const RECORD = new Set(["Record"]);
const HOMOMORPHIC = new Set(["Partial", "Readonly", "Required"]);

function isLibraryAlias(reading: TypeReading, type: Type, names: ReadonlySet<string>): boolean {
	const alias = type.getAliasSymbol();
	return alias !== undefined && names.has(alias.name) && isLibrarySymbol(reading, alias);
}

function hasBrandedLiteral(keys: Type): boolean {
	return (keys.isUnionType() ? keys.getTypes() : [keys]).some(
		(key) => key.isIntersectionType() && key.getTypes().some((member) => member.flags & (TypeFlags.StringLiteral | TypeFlags.NumberLiteral)),
	);
}

function writtenKeys(reading: TypeReading, type: Type): readonly Type[] {
	return declarationsOf(type.getSymbol()).flatMap((declaration) =>
		isMappedTypeNode(declaration) && declaration.typeParameter.constraint !== undefined
			? [reading.checker.getTypeFromTypeNode(declaration.typeParameter.constraint)]
			: [],
	);
}

const BRANDED_LITERAL_KEYS =
	"key the record by string or a string brand, or return an array of entries, since TypeScript keeps no property for a branded literal key and the wire would drop it";
const TYPE_PARAMETER_KEYS =
	"return a record keyed by string or a string brand, or an array of entries, since a mapped type whose keys come through a type parameter and that ends with no properties may have dropped branded literal keys, and write {} for an object meant to be empty";

// TypeScript makes neither a property nor an index signature of a branded literal key, so a Record or mapped type over one loses that key.
// The public API has no getter for a mapped type's keys, so they are read from what its declaration writes after `in`; keys written
// through a type parameter read as that parameter, so such a type that ends empty is refused unless it is a Record whose arguments say why.
export function droppedKeysFix(reading: TypeReading, type: Type): string | undefined {
	const keys = writtenKeys(reading, type);
	if (keys.some(hasBrandedLiteral)) {
		return BRANDED_LITERAL_KEYS;
	}
	const [argument] = type.getAliasTypeArguments() ?? [];
	if (isLibraryAlias(reading, type, RECORD)) {
		return argument !== undefined && hasBrandedLiteral(argument) ? BRANDED_LITERAL_KEYS : undefined;
	}
	if (
		keys.some((key) => key.flags & TypeFlags.TypeParameter)
		&& reading.checker.getPropertiesOfType(type).length === 0
		&& reading.checker.getIndexInfosOfType(type).length === 0
	) {
		return TYPE_PARAMETER_KEYS;
	}
	return argument !== undefined && isLibraryAlias(reading, type, HOMOMORPHIC) ? droppedKeysFix(reading, argument) : undefined;
}

export function isStringBrand(type: Type): boolean {
	return type.isIntersectionType() && type.getTypes().some((member) => member.flags & TypeFlags.StringLike);
}

function brandName(reading: TypeReading, type: Type): string | undefined {
	const keys = (type.isIntersectionType() ? type.getTypes() : [type])
		.filter(isBrand)
		.flatMap((member) => typeArguments(reading.checker, member))
		.flatMap((key) => (key.isUnionType() ? key.getTypes() : [key]))
		.flatMap((key) => (key.isStringLiteralType() ? [key.value] : []));
	return keys.length === 0 ? undefined : [...new Set(keys)].sort(byText).join(" & ");
}

function schemaPart(reading: TypeReading, member: Type): string {
	if (member.isStringLiteralType()) {
		return "Schema.Literal(...)";
	}
	if (member.flags & (TypeFlags.TemplateLiteral | TypeFlags.StringMapping)) {
		return "Schema.TemplateLiteral([...])";
	}
	return (isBranded(member) ? brandName(reading, member) : undefined) ?? reading.checker.typeToString(member);
}

function exampleOf(reading: TypeReading, members: readonly Type[]): string {
	const parts = [...new Set(members.map((member) => schemaPart(reading, member)))];
	const [only] = parts;
	return only !== undefined && members.length === 1 ? only : `Schema.Union([${parts.join(", ")}])`;
}

function unionText(reading: TypeReading, members: readonly Type[]): string {
	return members
		.map((member) => {
			const text = reading.checker.typeToString(member);
			return members.length > 1 && member.isIntersectionType() ? `(${text})` : text;
		})
		.join(" | ");
}

// A brand over any base, told by Effect's Brand since unknown & Brand<"B"> is Brand<"B"> itself, or an id the type system cannot check
// by itself such as names and a template, travels as the one schema the application exports whose Type has exactly these members,
// which checks the value again when the browser decodes it. The members are the type's own, or a union's without the null or
// undefined the wire already carries. A primitive intersected with an object of its own is a hand-written brand, refused with how to
// build one.
export function exportedForm(reading: TypeReading, type: Type, members: readonly Type[], path: string): WireForm | undefined {
	const schemas = [...reading.schemasOf(members)].sort((left, right) => byText(`${left.file} ${left.className}`, `${right.file} ${right.className}`));
	const [only] = schemas;
	if (only !== undefined && schemas.length === 1) {
		return { declared: only, form: "exported" };
	}
	const branded = members.length === 1 && isBranded(type);
	const brand = branded ? brandName(reading, type) : undefined;
	const wanted = brand === undefined ? `whose Type is ${unionText(reading, members)}` : `for the brand ${brand}`;
	if (only !== undefined) {
		const listed = schemas.map((schema) => `${schema.className} in ${schema.file}`).join(" and ");
		return reading.refuse(type, path, `export one schema ${wanted}, not ${schemas.length}: ${listed}`);
	}
	if (brand !== undefined) {
		return reading.refuse(
			type,
			path,
			`export one schema for the brand ${brand}, built with Schema.brand("${brand}"), from a module the operation imports`,
		);
	}
	return reading.refuse(
		type,
		path,
		branded
			? "return the unbranded type, or build the brand with Schema.brand and export its schema from a module the operation imports"
			: `export one schema ${wanted}, such as ${exampleOf(reading, members)}, from a module the operation imports`,
	);
}

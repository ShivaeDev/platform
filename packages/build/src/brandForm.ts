import ts from "typescript";
import { byText } from "#byText.ts";
import type { WireForm } from "#facts.ts";
import { declaredIn, type TypeReading, typeArguments } from "#typeReading.ts";

function isBrand(type: ts.Type): boolean {
	return type.getSymbol()?.name === "Brand" && declaredIn(type, "Brand");
}

export function isBranded(type: ts.Type): boolean {
	return isBrand(type) || (type.isIntersection() && type.types.some((member) => isBrand(member) || !(member.flags & ts.TypeFlags.Object)));
}

const RECORD = new Set(["Record"]);
const HOMOMORPHIC = new Set(["Partial", "Readonly", "Required"]);

function isLibraryAlias(reading: TypeReading, type: ts.Type, names: ReadonlySet<string>): boolean {
	const alias = type.aliasSymbol;
	return (
		alias !== undefined
		&& names.has(alias.name)
		&& alias.declarations?.some((declaration) => reading.program.isSourceFileDefaultLibrary(declaration.getSourceFile())) === true
	);
}

function hasBrandedLiteral(keys: ts.Type): boolean {
	return (keys.isUnion() ? keys.types : [keys]).some(
		(key) => key.isIntersection() && key.types.some((member) => member.flags & (ts.TypeFlags.StringLiteral | ts.TypeFlags.NumberLiteral)),
	);
}

function writtenKeys(reading: TypeReading, type: ts.Type): readonly ts.Type[] {
	return (type.getSymbol()?.declarations ?? []).flatMap((declaration) =>
		ts.isMappedTypeNode(declaration) && declaration.typeParameter.constraint !== undefined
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
export function droppedKeysFix(reading: TypeReading, type: ts.Type): string | undefined {
	const keys = writtenKeys(reading, type);
	if (keys.some(hasBrandedLiteral)) {
		return BRANDED_LITERAL_KEYS;
	}
	const [argument] = type.aliasTypeArguments ?? [];
	if (isLibraryAlias(reading, type, RECORD)) {
		return argument !== undefined && hasBrandedLiteral(argument) ? BRANDED_LITERAL_KEYS : undefined;
	}
	if (
		keys.some((key) => key.flags & ts.TypeFlags.TypeParameter)
		&& reading.checker.getPropertiesOfType(type).length === 0
		&& reading.checker.getIndexInfosOfType(type).length === 0
	) {
		return TYPE_PARAMETER_KEYS;
	}
	return argument !== undefined && isLibraryAlias(reading, type, HOMOMORPHIC) ? droppedKeysFix(reading, argument) : undefined;
}

export function isStringBrand(type: ts.Type): boolean {
	return type.isIntersection() && type.types.some((member) => member.flags & ts.TypeFlags.StringLike);
}

function brandName(reading: TypeReading, type: ts.Type): string | undefined {
	const keys = (type.isIntersection() ? type.types : [type])
		.filter(isBrand)
		.flatMap((member) => typeArguments(reading.checker, member))
		.flatMap((key) => (key.isUnion() ? key.types : [key]))
		.flatMap((key) => (key.isStringLiteral() ? [key.value] : []));
	return keys.length === 0 ? undefined : [...new Set(keys)].sort(byText).join(" & ");
}

function schemaPart(reading: TypeReading, member: ts.Type): string {
	if (member.isStringLiteral()) {
		return "Schema.Literal(...)";
	}
	if (member.flags & (ts.TypeFlags.TemplateLiteral | ts.TypeFlags.StringMapping)) {
		return "Schema.TemplateLiteral([...])";
	}
	return (isBranded(member) ? brandName(reading, member) : undefined) ?? reading.checker.typeToString(member);
}

function exampleOf(reading: TypeReading, members: readonly ts.Type[]): string {
	const parts = [...new Set(members.map((member) => schemaPart(reading, member)))];
	const [only] = parts;
	return only !== undefined && members.length === 1 ? only : `Schema.Union([${parts.join(", ")}])`;
}

function unionText(reading: TypeReading, members: readonly ts.Type[]): string {
	return members
		.map((member) => {
			const text = reading.checker.typeToString(member);
			return members.length > 1 && member.isIntersection() ? `(${text})` : text;
		})
		.join(" | ");
}

// A brand over any base, told by Effect's Brand since unknown & Brand<"B"> is Brand<"B"> itself, or an id the type system cannot check
// by itself such as names and a template, travels as the one schema the application exports whose Type has exactly these members,
// which checks the value again when the browser decodes it. The members are the type's own, or a union's without the null or
// undefined the wire already carries. A primitive intersected with an object of its own is a hand-written brand, refused with how to
// build one.
export function exportedForm(reading: TypeReading, type: ts.Type, members: readonly ts.Type[], path: string): WireForm | undefined {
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

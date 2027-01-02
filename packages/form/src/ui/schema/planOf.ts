import { Schema, SchemaAST } from "effect";
import { idOf, isDays, limitOf, literalsOf, membersOf } from "#ui/schema/checks.ts";
import type { CasesPlan, Common, Group, Plan } from "#ui/schema/Plan.ts";
import { pickReader, reader } from "#ui/schema/reader.ts";
import { isText, plainText, textPlan } from "#ui/schema/textPlan.ts";

const DATE = "effect/schema/Date";
const UTC = "effect/schema/DateTimeUtc";

type Kind = Plan extends infer P ? (P extends Plan ? Omit<P, keyof Common> : never) : never;

function own(ast: SchemaAST.AST): Kind {
	return { ast, kind: "own", read: reader(SchemaAST.toType(ast)) };
}

// The field that tells the cases apart: the usual names first, else any that holds a word of its own in each case.
function casesPlan(structs: readonly SchemaAST.Objects[]): CasesPlan | undefined {
	const names = structs[0]?.propertySignatures.map(({ name }) => name) ?? [];
	for (const name of ["_tag", "kind", ...names]) {
		const words = structs.flatMap(({ propertySignatures }) => {
			const type = propertySignatures.find((property) => property.name === name)?.type;
			return type !== undefined && SchemaAST.isLiteral(type) ? [String(type.literal)] : [];
		});
		if (new Set(words).size === structs.length) {
			const cases = new Map(structs.map((struct, index) => [words[index] ?? "", planOf(struct)]));
			return { cases, kind: "cases", read: pickReader(Schema.Literals(words).ast), tag: String(name) };
		}
	}
	return undefined;
}

function arrayPlan(ast: SchemaAST.AST, array: SchemaAST.Arrays, each: SchemaAST.AST): Kind {
	const read = reader(SchemaAST.toType(ast));
	const item = textPlan(each, false);
	return item === undefined
		? { ast, choices: membersOf(each).flatMap(literalsOf), kind: "many", read }
		: { item, kind: "list", most: Number(limitOf(array, "maxLength") ?? limitOf(array, "maximum") ?? Number.POSITIVE_INFINITY), read };
}

function daysPlan(ast: SchemaAST.AST, { propertySignatures }: SchemaAST.Objects): Kind {
	const unchecked = new SchemaAST.Objects(propertySignatures, []);
	return { isSpan: Schema.is(Schema.make(unchecked)), kind: "days", read: pickReader(SchemaAST.toType(ast), "Pick the days") };
}

function singlePlan(ast: SchemaAST.AST, only: SchemaAST.AST, mayBeBlank: boolean): Kind {
	const typed = SchemaAST.toType(ast);
	if (SchemaAST.isBoolean(only)) {
		return { ast, kind: "flag", read: reader(typed) };
	}
	if (!mayBeBlank && SchemaAST.isObjects(only) && only.indexSignatures.length === 0) {
		return { fields: planOf(only), kind: "group" };
	}
	if (!mayBeBlank && SchemaAST.isArrays(only) && only.elements.length === 0 && only.rest[0] !== undefined) {
		return arrayPlan(ast, only, only.rest[0]);
	}
	const id = idOf(SchemaAST.toType(only));
	return id === DATE || id === UTC ? { ast, kind: "moment", read: reader(typed), utc: id === UTC } : (textPlan(only, mayBeBlank) ?? own(ast));
}

function kindOf(ast: SchemaAST.AST, { nullable, optional }: Common): Kind {
	const members = membersOf(ast);
	const real = members.filter((member) => !(SchemaAST.isNull(member) || SchemaAST.isUndefined(member)));
	const [first] = real;
	if (first === undefined) {
		return own(ast);
	}
	if (real.length === 1 && SchemaAST.isObjects(first) && isDays(first)) {
		return daysPlan(ast, first);
	}
	if (real.every((member) => literalsOf(member).length > 0)) {
		const choices = real.flatMap(literalsOf);
		return choices.length === 1 && members.length === 1
			? { kind: "constant", value: choices[0] }
			: { ast, choices, kind: "choice", read: pickReader(SchemaAST.toType(ast)) };
	}
	const structs = real.filter((member) => SchemaAST.isObjects(member)).filter(({ indexSignatures }) => indexSignatures.length === 0);
	if (!optional && (real.length > 1 || nullable) && structs.length === real.length) {
		return casesPlan(structs) ?? own(ast);
	}
	if (real.length === 1) {
		return singlePlan(ast, first, nullable || optional);
	}
	return real.every((member) => isText(SchemaAST.toType(member)))
		? { ...plainText({}, reader(ast), nullable || optional), long: false, unit: undefined }
		: own(ast);
}

function fieldPlan(ast: SchemaAST.AST): Plan {
	const common: Common = {
		nullable: membersOf(ast).some((member) => SchemaAST.isNull(member)),
		optional: ast.context?.isOptional === true,
		start: ast.context?.constructorDefault,
	};
	return { ...common, ...kindOf(ast, common) };
}

export function planOf(ast: SchemaAST.Objects): Group {
	return ast.propertySignatures.map(({ name, type }) => [String(name), fieldPlan(type)]);
}

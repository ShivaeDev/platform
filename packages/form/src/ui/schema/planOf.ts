import { Schema, SchemaAST } from "effect";
import { THERE } from "#ui/schema/caseIn.ts";
import { idOf, isDays, isUnionOfOne, limitOf, literalsOf, membersOf } from "#ui/schema/checks.ts";
import type { CasesPlan, Common, Group, Kind, Plan } from "#ui/schema/Plan.ts";
import { pickReader, reader } from "#ui/schema/reader.ts";
import { rowsPlan } from "#ui/schema/rowsPlan.ts";
import { tablePlan } from "#ui/schema/tablePlan.ts";
import { isText, plainText, textPlan } from "#ui/schema/textPlan.ts";

const DATE = "effect/schema/Date";
const UTC = "effect/schema/DateTimeUtc";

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

// What every place of a list holds, also of one that is never empty. A tuple is no list.
function itemOf(ast: SchemaAST.AST): SchemaAST.AST | undefined {
	return SchemaAST.isArrays(ast) && ast.elements.every((first) => first === ast.rest[0]) ? ast.rest[0] : undefined;
}

function singlePlan(ast: SchemaAST.AST, only: SchemaAST.AST, mayBeBlank: boolean): Kind {
	const typed = SchemaAST.toType(ast);
	if (SchemaAST.isBoolean(only)) {
		return { ast, kind: "flag", read: reader(typed) };
	}
	const item = itemOf(only);
	const rows = rowsPlan(ast, only, item && fieldPlan(item));
	if (rows !== undefined) {
		return rows;
	}
	if (!mayBeBlank && SchemaAST.isArrays(only) && item !== undefined) {
		return arrayPlan(ast, only, item);
	}
	const id = idOf(SchemaAST.toType(only));
	return id === DATE || id === UTC ? { ast, kind: "moment", read: reader(typed), utc: id === UTC } : (textPlan(only, mayBeBlank) ?? own(ast));
}

function choicePlan(ast: SchemaAST.AST, members: readonly SchemaAST.AST[]): Kind {
	const choices = members.flatMap(literalsOf);
	return choices.length === 1 && membersOf(ast).length === 1
		? { kind: "constant", value: choices[0] }
		: { ast, choices, kind: "choice", read: pickReader(SchemaAST.toType(ast)) };
}

function onePlan(ast: SchemaAST.AST, only: SchemaAST.AST, mayBeMissing: boolean): Kind {
	const [table, ...others] = SchemaAST.isObjects(only) && only.propertySignatures.length === 0 ? only.indexSignatures : [];
	if (SchemaAST.isObjects(only) && table !== undefined && others.length === 0) {
		return tablePlan(ast, only, table, fieldPlan);
	}
	if (!SchemaAST.isObjects(only) || only.indexSignatures.length > 0) {
		return singlePlan(ast, only, mayBeMissing);
	}
	if (isDays(only)) {
		return daysPlan(ast, only);
	}
	return mayBeMissing
		? { cases: new Map([["true", planOf(only)]]), kind: "cases", read: (there) => ({ value: there }), tag: THERE }
		: { fields: planOf(only), kind: "group" };
}

function kindOf(ast: SchemaAST.AST, { nullable, optional }: Common): Kind {
	const real = membersOf(ast).filter((member) => !(SchemaAST.isNull(member) || SchemaAST.isUndefined(member)));
	const [first] = real;
	if (first === undefined) {
		return own(ast);
	}
	if (real.every((member) => literalsOf(member).length > 0)) {
		return choicePlan(ast, real);
	}
	const cases = isUnionOfOne(ast) && SchemaAST.isObjects(first) ? casesPlan([first]) : undefined;
	if (cases !== undefined) {
		return cases;
	}
	if (real.length === 1) {
		return onePlan(ast, first, nullable || optional);
	}
	const structs = real.filter((member) => SchemaAST.isObjects(member)).filter(({ indexSignatures }) => indexSignatures.length === 0);
	if (structs.length === real.length) {
		return casesPlan(structs) ?? own(ast);
	}
	return real.every((member) => isText(SchemaAST.toType(member)))
		? { ...plainText({}, reader(ast), nullable || optional), long: false, unit: undefined }
		: own(ast);
}

function fieldPlan(ast: SchemaAST.AST, optional = ast.context?.isOptional === true): Plan {
	const common: Common = {
		nullable: membersOf(ast).some((member) => SchemaAST.isNull(member)),
		optional,
		start: ast.context?.constructorDefault,
	};
	return { ...common, ...kindOf(ast, common) };
}

export function planOf(ast: SchemaAST.Objects): Group {
	return ast.propertySignatures.map(({ name, type }) => [String(name), fieldPlan(type)]);
}

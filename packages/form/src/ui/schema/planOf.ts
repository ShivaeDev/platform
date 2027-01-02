import { Schema, SchemaAST } from "effect";
import { THERE } from "#ui/schema/caseIn.ts";
import { idOf, isDays, itemOf, limitOf, literalsOf, membersOf } from "#ui/schema/checks.ts";
import type { CasesPlan, Common, Group, Plan } from "#ui/schema/Plan.ts";
import { pickReader, reader, rowsReader } from "#ui/schema/reader.ts";
import { controlOf, saidAtKey, titleOf, titlesOf } from "#ui/schema/saidOn.ts";
import { isText, plainText, textPlan } from "#ui/schema/textPlan.ts";
import { accepts } from "#ui/state/accepts.ts";

const DATE = "effect/schema/Date";
const UTC = "effect/schema/DateTimeUtc";

type Kind = Plan extends infer P ? (P extends Plan ? Omit<P, keyof Common> : never) : never;

function own(ast: SchemaAST.AST): Kind {
	return { ast, kind: "own", read: reader(SchemaAST.toType(ast)) };
}

function casesPlan(structs: readonly SchemaAST.Objects[]): CasesPlan | undefined {
	const names = structs[0]?.propertySignatures.map(({ name }) => name) ?? [];
	for (const name of ["_tag", "kind", ...names]) {
		const words = structs.flatMap(({ propertySignatures }) => {
			const type = propertySignatures.find((property) => property.name === name)?.type;
			return type !== undefined && SchemaAST.isLiteral(type) ? [String(type.literal)] : [];
		});
		if (new Set(words).size === structs.length) {
			const cases = new Map(structs.map((struct, index) => [words[index] ?? "", planOf(struct)]));
			const titles = new Map(
				structs.flatMap((struct, index) => (titleOf(struct) === undefined ? [] : [[words[index], titleOf(struct) ?? ""] as const])),
			);
			return { cases, kind: "cases", read: pickReader(Schema.Literals(words).ast), tag: String(name), titles };
		}
	}
	return undefined;
}

function arrayPlan(ast: SchemaAST.AST, array: SchemaAST.Arrays, each: SchemaAST.AST): Kind {
	const read = reader(SchemaAST.toType(ast));
	const item = textPlan(each, false);
	return item === undefined
		? { ast, choices: membersOf(each).flatMap(literalsOf), kind: "many", read, titles: titlesOf(membersOf(each)) }
		: { item, kind: "list", most: Number(limitOf(array, "maxLength") ?? limitOf(array, "maximum") ?? Number.POSITIVE_INFINITY), read };
}

function rowsPlan(ast: SchemaAST.AST, only: SchemaAST.AST): Kind | undefined {
	const item = itemOf(only);
	const row = item === undefined ? undefined : { ...fieldPlan(item), title: titleOf(item) };
	return row?.kind === "cases" || row?.kind === "group"
		? {
				accepts: accepts(Schema.make(only)),
				ast,
				kind: "rows",
				least: Number(limitOf(only, "minLength") ?? limitOf(only, "minimum") ?? (SchemaAST.isArrays(only) ? only.elements.length : 0)),
				most: Number(limitOf(only, "maxLength") ?? limitOf(only, "maximum") ?? Number.POSITIVE_INFINITY),
				read: rowsReader(SchemaAST.toType(only)),
				row,
			}
		: undefined;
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
	const rows = rowsPlan(ast, only);
	if (rows !== undefined) {
		return rows;
	}
	const item = itemOf(only);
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
		: { ast, choices, kind: "choice", read: pickReader(SchemaAST.toType(ast)), titles: titlesOf(members) };
}

function onePlan(ast: SchemaAST.AST, only: SchemaAST.AST, mayBeMissing: boolean): Kind {
	if (!SchemaAST.isObjects(only) || only.indexSignatures.length > 0) {
		return singlePlan(ast, only, mayBeMissing);
	}
	if (isDays(only)) {
		return daysPlan(ast, only);
	}
	return mayBeMissing
		? { cases: new Map([["true", planOf(only)]]), kind: "cases", read: (there) => ({ value: there }), tag: THERE, titles: new Map() }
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

function fieldPlan(ast: SchemaAST.AST): Plan {
	const common: Common = {
		byControl: controlOf(ast),
		nullable: membersOf(ast).some((member) => SchemaAST.isNull(member)),
		optional: ast.context?.isOptional === true,
		start: ast.context?.constructorDefault,
		...saidAtKey(ast),
	};
	return { ...common, ...kindOf(ast, common) };
}

export function planOf(ast: SchemaAST.Objects): Group {
	return ast.propertySignatures.map(({ name, type }) => [String(name), fieldPlan(type)]);
}

import { Schema, SchemaAST } from "effect";
import { TAKEN } from "#ui/schema/checks.ts";
import type { Plan, RowsPlan } from "#ui/schema/Plan.ts";
import { keyIn, outward } from "#ui/schema/records.ts";
import { accepts } from "#ui/state/accepts.ts";

type FieldPlan = (ast: SchemaAST.AST, optional?: boolean) => Plan;

// A row whose key somebody left empty would be lost without a word, also where the schema takes any text.
function keyPlan(plan: Plan): Plan {
	return plan.kind === "text"
		? {
				...plan,
				attrs: { ...plan.attrs, "aria-required": "true" },
				read: (draft) => (String(draft).trim() === "" ? { wrong: "Required" } : plan.read(draft)),
			}
		: plan;
}

// A table, such as an amount for each item, is asked for as rows of a key and a value.
export function tablePlan(
	ast: SchemaAST.AST,
	only: SchemaAST.Objects,
	{ parameter, type }: SchemaAST.IndexSignature,
	fieldPlan: FieldPlan,
): RowsPlan {
	const bare = { nullable: false, optional: false, start: undefined };
	function rowWith(value: Plan): RowsPlan["row"] {
		return {
			...bare,
			fields: [
				["key", keyPlan(fieldPlan(parameter))],
				["value", value],
			],
			kind: "group",
		};
	}
	const check = accepts(Schema.make(only));
	const isCounted = SchemaAST.isNumber(SchemaAST.toType(parameter));
	const rows: RowsPlan = {
		accepts: (held) => check(outward(plan, held)),
		ast,
		kind: "rows",
		least: 0,
		most: Number.POSITIVE_INFINITY,
		read: (held) => ({ value: held }),
		row: rowWith(fieldPlan(type)),
		table: { keyOf: isCounted ? Number : String, named: rowWith(fieldPlan(type, !SchemaAST.isArrays(type))) },
		unique: [{ by: keyIn, words: TAKEN }],
	};
	const plan: Plan = { ...bare, ...rows };
	return rows;
}

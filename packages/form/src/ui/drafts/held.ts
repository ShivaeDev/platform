import { Option, type SchemaAST } from "effect";
import { asJson, type Kept } from "#ui/drafts/turns.ts";
import { caseIn, THERE } from "#ui/schema/caseIn.ts";
import type { Group, Plan, Values } from "#ui/schema/Plan.ts";
import { itemsIn, valuesIn } from "#ui/schema/valuesIn.ts";

// A value that a schema refuses, such as a choice that it no longer has, is kept as it is, so that it is still there to be put right.
function asHeld(ast: SchemaAST.AST): Kept {
	const { from, to } = asJson(ast);
	const plain = Option.liftPredicate((value: unknown) => value === null || ["boolean", "number", "string"].includes(typeof value));
	return { from: (value) => Option.orElse(from(value), () => plain(value)), to: (value) => Option.orElse(to(value), () => plain(value)) };
}

// What a field holds, and not its text: each field of it by itself, because a newer version of the app may ask for one more.
export function held(plan: Plan, way: keyof Kept, value: unknown): Option.Option<unknown> {
	if (value === null || value === undefined) {
		return Option.some(value);
	}
	if (plan.kind === "rows") {
		return Option.all(itemsIn(value).map((row) => held(plan.row, way, row)));
	}
	const values = valuesIn(value);
	if (plan.kind === "group" && values !== undefined) {
		return heldIn(plan.fields, way, values);
	}
	if (plan.kind === "cases" && values !== undefined) {
		const tag = caseIn(plan, value);
		return Option.map(heldIn(plan.cases.get(String(tag)) ?? [], way, values), (fields) =>
			plan.tag === THERE ? fields : { ...fields, [plan.tag]: tag },
		);
	}
	return "ast" in plan ? asHeld(plan.ast)[way](value) : Option.some(value);
}

function heldIn(group: Group, way: keyof Kept, values: Values): Option.Option<Values> {
	return Option.all(Object.fromEntries(group.flatMap(([name, plan]) => (name in values ? [[name, held(plan, way, values[name])]] : []))));
}

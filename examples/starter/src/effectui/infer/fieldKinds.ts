import { Schema, type SchemaAST } from "effect";
import { NumberFromInput, OptionalNumberFromInput } from "@shivaedev/form/numberFromInput.ts";

export interface FieldPlan {
	readonly attrs: Readonly<Record<string, string>>;
	readonly blank: unknown;
	readonly codec: Schema.Codec<unknown, unknown>;
	readonly kind: "choice" | "flag" | "number" | "text";
}

// What the control of a payload field looks like, from its schema alone. A list or an object has no obvious control.
export function planOf(schema: Schema.Top): FieldPlan | undefined {
	const codec = schema as unknown as Schema.Codec<unknown, unknown>;
	const { ast } = schema;
	const members = ast._tag === "Union" ? ast.types : [ast];
	const nullable = members.some((member) => member._tag === "Null");
	const real = members.filter((member) => member._tag !== "Null");
	const [first] = real;
	if (first === undefined) {
		return;
	}
	const attrs = { ...limits(first), ...limits(ast), ...(nullable ? {} : { "aria-required": "true" }) };
	if (real.every((member) => member._tag === "Literal")) {
		return { attrs: {}, blank: nullable ? null : undefined, codec, kind: "choice" };
	}
	if (real.length > 1) {
		return;
	}
	if (first._tag === "Boolean") {
		return { attrs: {}, blank: false, codec, kind: "flag" };
	}
	if (first._tag === "Number") {
		const text = nullable ? OptionalNumberFromInput : NumberFromInput;
		return {
			attrs: { ...attrs, inputmode: "step" in attrs ? "numeric" : "decimal" },
			blank: "",
			codec: text.pipe(Schema.decodeTo(codec as never)) as never,
			kind: "number",
		};
	}
	if (first._tag === "String") {
		return { attrs, blank: "", codec: codec, kind: "text" };
	}
	return;
}

// The values a control starts from when a row fills it.
export function shownValue(plan: FieldPlan, value: unknown): unknown {
	return plan.kind === "number" || plan.kind === "text" ? String(value ?? "") : value;
}

export function readValue(plan: FieldPlan, value: unknown): unknown {
	return plan.kind === "text" && value === "" && Schema.is(plan.codec)(null) ? null : value;
}

function limits(ast: SchemaAST.AST): Readonly<Record<string, string>> {
	const found: Record<string, string> = {};
	for (const check of ast.checks ?? []) {
		const { representation } = (check.annotations ?? {}) as {
			readonly representation?: { readonly id: string; readonly payload?: Readonly<Record<string, unknown>> };
		};
		const { maximum, maxLength, minimum } = representation?.payload ?? {};
		const id = representation?.id.replace("effect/schema/", "");
		if (id === "isInt") {
			found["step"] = "1";
		}
		if (maximum !== undefined && id !== "isBetweenLength") {
			found["max"] = String(maximum);
		}
		if (minimum !== undefined && id !== "isBetweenLength") {
			found["min"] = String(minimum);
		}
		if (maxLength !== undefined) {
			found["maxlength"] = String(maxLength);
		}
	}
	return found;
}

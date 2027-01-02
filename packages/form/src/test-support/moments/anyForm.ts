import { Arbitrary, Effect, Schema } from "effect";
import { propsOf } from "#test/moments/explored.ts";
import type { Group, Plan, Values } from "#ui/schema/Plan.ts";
import { emptyState } from "#ui/state/form.ts";
import { formRules } from "#ui/state/formRules.ts";
import { typed } from "#ui/state/typed.ts";

const Leaf = Schema.Struct({
	kind: Schema.Literals(["choice", "day", "flag", "maybeOne", "maybeText", "number", "one", "ones", "picks", "text", "texts", "time"]),
});
type Leaf = typeof Leaf.Type;

// The shape of a schema, which makes schemas themselves something to draw at random.
type Shape =
	| Leaf
	| { readonly kind: "cases"; readonly of: readonly Fields[] }
	| { readonly kind: "group" | "maybeGroup" | "maybeRows" | "rows"; readonly of: Fields };
type Fields = readonly Shape[];
function shapes(depth: number): Schema.Codec<Shape> {
	if (depth === 0) {
		return Leaf;
	}
	const fields = Schema.Array(shapes(depth - 1)).check(Schema.isMinLength(1), Schema.isMaxLength(3));
	return Schema.Union([
		Leaf,
		Schema.Struct({ kind: Schema.Literal("cases"), of: Schema.Array(fields).check(Schema.isMinLength(2), Schema.isMaxLength(3)) }),
		Schema.Struct({ kind: Schema.Literals(["group", "maybeGroup", "maybeRows", "rows"]), of: fields }),
	]);
}

const One = Schema.String.pipe(Schema.brand("One"));
const LEAVES = {
	choice: () => Schema.Literals(["a", "b"]),
	day: () => Schema.String.check(Schema.isPattern(/^20[0-2]\d-0[1-9]-1\d$/u)),
	flag: () => Schema.Boolean,
	maybeOne: () => Schema.optionalKey(Schema.NullOr(One)),
	maybeText: () => Schema.optionalKey(Schema.NullOr(Schema.String)),
	number: () => Schema.Finite,
	one: () => One,
	ones: () => Schema.Array(One.check(Schema.isPattern(/^[a-z ]{1,4}[a-z]$/u))),
	picks: () => Schema.Array(Schema.Literals([1, 2, 3])),
	text: () => Schema.String,
	texts: () => Schema.Array(Schema.String.check(Schema.isPattern(/^[a-z ]{1,4}[a-z]$/u))),
	time: () => Schema.DateTimeUtc,
};
const BRANCHES = {
	group: (fields: Schema.Struct<Schema.Struct.Fields>) => fields,
	maybeGroup: (fields: Schema.Struct<Schema.Struct.Fields>) => Schema.optionalKey(Schema.NullOr(fields)),
	maybeRows: (fields: Schema.Struct<Schema.Struct.Fields>) => Schema.optionalKey(Schema.NullOr(Schema.Array(fields))),
	rows: (fields: Schema.Struct<Schema.Struct.Fields>) => Schema.Array(fields),
};
function isLeaf(shape: Shape): shape is Leaf {
	return shape.kind in LEAVES;
}
function schemaOf(shape: Shape): Schema.Struct.Fields[string] {
	if (isLeaf(shape)) {
		return LEAVES[shape.kind]();
	}
	return shape.kind === "cases"
		? Schema.Union(shape.of.map((fields, at) => Schema.Struct({ kind: Schema.Literal(`case ${at}`), ...fieldsOf(fields) })))
		: BRANCHES[shape.kind](Schema.Struct(fieldsOf(shape.of)));
}
function fieldsOf(fields: Fields): Schema.Struct.Fields {
	return Object.fromEntries(fields.map((shape, at) => [`f${at}`, schemaOf(shape)]));
}

function leavesOf(fields: Fields, prefix = ""): readonly (readonly [path: string, isOne: boolean])[] {
	return fields.flatMap((shape, at) => {
		const path = `${prefix}f${at}`;
		if (isLeaf(shape)) {
			return [[path, ["maybeOne", "one", "ones"].includes(shape.kind)] as const];
		}
		return shape.kind === "cases"
			? shape.of.flatMap((inside, which) => leavesOf(inside, `${path}.case ${which}.`))
			: leavesOf(shape.of, `${path}.${shape.kind === "maybeGroup" ? "true." : ""}`);
	});
}
function plannedIn(group: Group, prefix = ""): readonly (readonly [path: string, isOne: boolean])[] {
	return group.flatMap(([name, plan]) => plannedAt(plan, prefix + name));
}
function plannedAt(plan: Plan, path: string): readonly (readonly [path: string, isOne: boolean])[] {
	switch (plan.kind) {
		case "constant":
			return [];
		case "group":
			return plannedIn(plan.fields, `${path}.`);
		case "rows":
			return plannedAt(plan.row, path);
		case "cases":
			return [...plan.cases].flatMap(([tag, fields]) => plannedIn(fields, `${path}.${tag}.`));
		default:
			return [[path, plan.brand === "One"]];
	}
}

function payloadOf(fields: Fields) {
	return Schema.Struct({ id: Schema.String, ...fieldsOf(fields) });
}
interface Drawing {
	readonly fields: Fields;
	readonly row: Values;
}
const AnyForm = Arbitrary.flatMap(Arbitrary.schema(Schema.Array(shapes(3)).check(Schema.isMinLength(1), Schema.isMaxLength(3))), (fields) =>
	Arbitrary.map(Arbitrary.schema(Schema.toType(payloadOf(fields))), (row): Drawing => ({ fields, row })),
);

function opened({ fields, row }: Drawing) {
	const rules = formRules({ name: "Form", payload: payloadOf(fields) });
	const leaves = { planned: plannedIn(rules.plan.filter(([name]) => name !== "id")), said: leavesOf(fields) };
	return { leaves, props: propsOf(rules.recordIn(row)), row, rules, state: emptyState(rules.starting()) };
}
export type Opened = ReturnType<typeof opened>;

export function typedAgain({ props, rules, state }: Opened) {
	return Object.entries(rules.reading(state, props).drafts)
		.filter(([, value]) => value !== undefined && String(value).trim() !== "")
		.reduce((now, [path, value]) => typed(rules, now, props, { also: {}, at: null, path, value }), state);
}

// The smallest form for which this does not hold, in words, or nothing.
export function anyForm(holds: (form: Opened) => boolean) {
	return Effect.map(
		Arbitrary.checkEffect(AnyForm, (drawing) => holds(opened(drawing)), { maxShrinks: 300, runs: 200, seed: 11, size: 3 }),
		Arbitrary.formatCheckFailure,
	);
}

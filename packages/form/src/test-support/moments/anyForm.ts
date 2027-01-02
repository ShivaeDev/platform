import { Arbitrary, DateTime, Effect, Schema } from "effect";
import { propsOf } from "#test/moments/explored.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";
import { emptyState } from "#ui/state/form.ts";
import { formRules } from "#ui/state/formRules.ts";
import { typed } from "#ui/state/typed.ts";

const Leaf = Schema.Struct({ kind: Schema.Literals(["choice", "day", "flag", "maybeText", "number", "picks", "text", "texts", "time"]) });
type Leaf = typeof Leaf.Type;

type Shape =
	| Leaf
	| { readonly kind: "cases"; readonly of: readonly Fields[] }
	| { readonly kind: "maybeTable" | "table"; readonly key: Key; readonly of: Shape }
	| { readonly kind: "group" | "maybeGroup" | "maybeRows" | "rows"; readonly of: Fields };
type Fields = readonly Shape[];
const Key = Schema.Literals(["code", "dotted", "id", "number", "words"]);
type Key = typeof Key.Type;
function shapes(depth: number): Schema.Codec<Shape> {
	if (depth === 0) {
		return Leaf;
	}
	const fields = Schema.Array(shapes(depth - 1)).check(Schema.isMinLength(1), Schema.isMaxLength(3));
	return Schema.Union([
		Leaf,
		Schema.Struct({ kind: Schema.Literal("cases"), of: Schema.Array(fields).check(Schema.isMinLength(2), Schema.isMaxLength(3)) }),
		Schema.Struct({ kind: Schema.Literals(["group", "maybeGroup", "maybeRows", "rows"]), of: fields }),
		Schema.Struct({ key: Key, kind: Schema.Literals(["maybeTable", "table"]), of: shapes(depth - 1) }),
	]);
}

const LEAVES = {
	choice: () => Schema.Literals(["a", "b"]),
	day: () => Schema.String.check(Schema.isPattern(/^20[0-2]\d-0[1-9]-1\d$/u)),
	flag: () => Schema.Boolean,
	maybeText: () => Schema.String,
	number: () => Schema.Finite,
	picks: () => Schema.Array(Schema.Literals([1, 2, 3])),
	text: () => Schema.String,
	texts: () => Schema.Array(Schema.String.check(Schema.isPattern(/^[a-z ]{1,4}[a-z]$/u))),
	time: () => Schema.DateTimeUtc,
};
// What a table may be keyed by: also words with dots as in a path, and numbers, which a table holds as text.
const KEYS = {
	code: () => Schema.Literals(["a", "b.c", "1"]),
	dotted: () => Schema.String.check(Schema.isPattern(/^[a-c]\.[a-c](?:\.[a-c])?$/u)),
	id: () => Schema.String.check(Schema.isPattern(/^[a-z0-9_]{1,3}$/u)).pipe(Schema.brand("Id")),
	number: () => Schema.Int,
	words: () => Schema.NonEmptyString,
};

function heldIn(shape: Shape): Schema.Top {
	switch (shape.kind) {
		case "cases":
			return Schema.Union(shape.of.map((fields, at) => Schema.Struct({ kind: Schema.Literal(`case ${at}`), ...fieldsOf(fields) })));
		case "group":
		case "maybeGroup":
			return Schema.Struct(fieldsOf(shape.of));
		case "maybeRows":
		case "rows":
			return Schema.Array(Schema.Struct(fieldsOf(shape.of)));
		case "maybeTable":
		case "table":
			return shape.key === "code"
				? Schema.Record(KEYS.code(), Schema.optionalKey(entryOf(shape.of)))
				: Schema.Record(KEYS[shape.key](), entryOf(shape.of));
		default:
			return LEAVES[shape.kind]();
	}
}
// A table says by itself that an entry may be absent, so what it holds may be null and not be left out.
function entryOf(shape: Shape): Schema.Top {
	return shape.kind.startsWith("maybe") ? Schema.NullOr(heldIn(shape)) : heldIn(shape);
}
function schemaOf(shape: Shape): Schema.Top {
	return shape.kind.startsWith("maybe") ? Schema.optionalKey(entryOf(shape)) : heldIn(shape);
}
function fieldsOf(fields: Fields): Schema.Struct.Fields {
	return Object.fromEntries(fields.map((shape, at) => [`f${at}`, schemaOf(shape)]));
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
	return { props: propsOf(rules.recordIn(row)), row, rules, state: emptyState(rules.starting()) };
}
export type Opened = ReturnType<typeof opened>;

export function named({ props, row, rules, ...form }: Opened): Opened {
	const entries = rules.plan.flatMap(([name, plan]) => {
		if (plan.kind !== "rows" || plan.table === undefined) {
			return [];
		}
		const [, key] = (plan.row.kind === "group" && plan.row.fields[0]) || [];
		const more = ["77", "c.c.c"].filter((each) => key !== undefined && "read" in key && "value" in key.read(each));
		return [[name, [...Object.keys(valuesIn(row[name]) ?? {}), ...more].map(plan.table.keyOf)] as const];
	});
	return { ...form, props: { ...props, drawn: { ...props.drawn, entries: new Map(entries) } }, row, rules };
}

export function placesIn(value: unknown, path = ""): readonly string[] {
	const inside = typeof value === "object" && value !== null && !DateTime.isDateTime(value) ? Object.entries(value) : [];
	return inside.flatMap(([name, each]) => [`${path}${name}`, ...placesIn(each, `${path}${name}.`)]);
}

export function typedAgain({ props, rules, state }: Opened) {
	return Object.entries(rules.reading(state, props).drafts)
		.filter(([, value]) => value !== undefined && String(value).trim() !== "")
		.reduce((now, [path, value]) => typed(rules, now, props, { also: {}, at: null, path, value }), state);
}

export function anyForm(holds: (form: Opened) => boolean) {
	return Effect.map(
		Arbitrary.checkEffect(AnyForm, (drawing) => holds(opened(drawing)), { maxShrinks: 300, runs: 200, seed: 11, size: 3 }),
		Arbitrary.formatCheckFailure,
	);
}

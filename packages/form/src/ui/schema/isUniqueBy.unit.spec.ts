import { Arbitrary, Effect, Schema } from "effect";
import { expect, it } from "vitest";
import { isUniqueBy } from "@shivaedev/contract/isUniqueBy.ts";
import type { RowsPlan } from "#ui/schema/Plan.ts";
import { planOf } from "#ui/schema/planOf.ts";
import { markedRows, takenAmong, withAt } from "#ui/schema/takenAmong.ts";
import { takenTwice } from "#ui/schema/takenTwice.ts";

const Kind = Schema.Literals(["coins", "item", "note"]);
const Item = Schema.Literals(["", "a", "b"]);
const Row = Schema.Struct({ item: Item, kind: Kind, name: Schema.Literals(["", "Ada", "ADA", "Bo"]) });
type Row = typeof Row.Type;

// What apps say: one field, one field in other letters, two fields together, or a kind of which some may come again.
const ANSWERS: readonly ((row: Row) => string | readonly string[] | undefined)[] = [
	({ item }) => item,
	({ name }) => name.toLowerCase(),
	({ item, kind }) => [kind, item],
	({ item, kind }) => (kind === "item" ? item : kind),
	({ kind }) => (kind === "note" ? undefined : kind),
];
// A form also asks about rows that somebody is still writing.
const Given = Schema.Struct({
	field: Schema.Literals(["item", "kind", "name"]),
	nth: Schema.Int.check(Schema.isBetween({ maximum: 99, minimum: 0 })),
	rows: Schema.Array(Row),
	some: Schema.Array(Schema.Struct({ item: Schema.optionalKey(Item), kind: Schema.optionalKey(Kind), name: Schema.optionalKey(Row.fields.name) })),
});

function planFor(answer: (row: Row) => string | readonly string[] | undefined) {
	const schema = Schema.Array(Row).check(isUniqueBy(answer, { message: "Once" }));
	const [[, plan] = []] = planOf(Schema.Struct({ rows: schema }).ast);
	return { accepts: Schema.is(schema), plan: plan?.kind === "rows" ? plan : undefined };
}
type Asks = (given: typeof Given.Type & { readonly accepts: (rows: unknown) => boolean; readonly plan: RowsPlan }) => boolean;
function holds(law: Asks) {
	for (const answer of ANSWERS) {
		const { accepts, plan } = planFor(answer);
		const checked = Effect.runSync(
			Arbitrary.checkEffect(Arbitrary.schema(Given), (given) => plan !== undefined && law({ ...given, accepts, plan }), { runs: 1000 }),
		);
		expect(Arbitrary.formatCheckFailure(checked)).toBeUndefined();
	}
}

it("the form finds a row that comes twice exactly where the server refuses the list", () => {
	holds(({ accepts, plan, rows }) => {
		const isUnique = takenTwice(plan, rows).length === 0;
		return accepts(rows) ? isUnique : !isUnique;
	});
});
it("without the rows that come twice the server takes the list", () => {
	holds(({ accepts, plan, rows }) => {
		const twice = new Set(takenTwice(plan, rows).map(([at]) => at));
		return accepts(rows.filter((_, at) => !twice.has(at)));
	});
});
it("what is still offered makes no row come twice, and what is taken does, also among unfinished rows", () => {
	holds(({ field, nth, plan, some }) => {
		const rows = some;
		const own = nth % Math.max(rows.length, 1);
		const values = Row.fields[field].literals;
		const { taken } = takenAmong(markedRows(plan, rows), { names: [field], own }, values);
		const before = takenTwice(plan, rows).length;
		return (
			rows.length === 0
			|| values.every((value) => {
				const after = takenTwice(plan, rows.with(own, withAt(rows[own] ?? {}, [field], value))).length;
				return taken.has(value) ? after > 0 : after <= before;
			})
		);
	});
});
it("a list that has Effect's own `isUnique` tells whole rows that come twice", () => {
	const [[, plan] = []] = planOf(
		Schema.Struct({ rows: Schema.Array(Schema.Struct({ item: Item })).check(Schema.isUnique({ message: "Once" })) }).ast,
	);
	expect(plan?.kind === "rows" && takenTwice(plan, [{ item: "a" }, { item: "b" }, { item: "a" }])).toStrictEqual([[2, "Once"]]);
});

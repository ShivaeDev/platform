import { Arbitrary, Effect, Equal, Schema } from "effect";
import { propsOf } from "#test/moments/explored.ts";
import type { Group, Plan, Values } from "#ui/schema/Plan.ts";
import { keyOf, rowsIn } from "#ui/schema/rows.ts";
import { emptyState, type FormState } from "#ui/state/form.ts";
import { type FormRules, formRules } from "#ui/state/formRules.ts";
import { addedRow, removedRow } from "#ui/state/rowEdits.ts";
import { typed } from "#ui/state/typed.ts";

const Text = Schema.Trim.check(Schema.isNonEmpty(), Schema.isMaxLength(20));
const Small = Schema.Int.check(Schema.isBetween({ maximum: 9, minimum: 0 }));
const Line = Schema.Struct({
	at: Schema.Date.pipe(Schema.withConstructorDefault(Effect.sync(() => new Date(0)))),
	count: Small.pipe(Schema.withConstructorDefault(Effect.succeed(1))),
	note: Schema.NullOr(Text),
	text: Text,
	tip: Schema.optionalKey(Text),
});
const Step = Schema.Union([
	Schema.Struct({ kind: Schema.Literal("bake"), minutes: Small }),
	Schema.Struct({ kind: Schema.Literal("mix"), tools: Schema.Array(Schema.Struct({ name: Text })) }),
]);
const Shop = Schema.Struct({
	address: Schema.Struct({ city: Text, zip: Schema.NullOr(Text) }),
	gift: Schema.NullOr(Schema.Struct({ cards: Schema.Array(Schema.Struct({ from: Text })), wrapped: Schema.Boolean })),
	id: Schema.Literal("1"),
	lines: Schema.Array(Line),
	maybe: Schema.NullOr(Schema.Array(Line)),
	sometimes: Schema.optionalKey(Schema.Array(Schema.Struct({ name: Text }))),
	steps: Schema.Array(Step),
});
export type Shop = typeof Shop.Type;

export const rules: FormRules = formRules({ name: "shop", payload: Shop });
const Acts = Schema.Array(
	Schema.Struct({
		nth: Small,
		what: Schema.Literals(["adds", "removes", "types", "blanks"]),
		which: Schema.Int.check(Schema.isBetween({ maximum: 99, minimum: 0 })),
	}),
).check(Schema.isMaxLength(8));
const World = Arbitrary.schema(Schema.Struct({ acts: Acts, newer: Shop, shop: Shop }));

export function onScreen(row: Values) {
	return { ...propsOf(Object.fromEntries(rules.plan)), row };
}

interface Place {
	readonly kind: "list" | "text";
	readonly path: string;
}
export function placesIn(group: Group, drafts: Values, prefix = ""): readonly Place[] {
	return group.flatMap(([name, plan]) => placesAt(plan, prefix + name, drafts));
}
function placesAt(plan: Plan, path: string, drafts: Values): readonly Place[] {
	switch (plan.kind) {
		case "group":
			return placesIn(plan.fields, drafts, `${path}.`);
		case "cases":
			return placesIn(plan.cases.get(String(drafts[`${path}.${plan.tag}`])) ?? [], drafts, `${path}.`);
		case "rows":
			return [{ kind: "list", path }, ...rowsIn(drafts[path]).flatMap((row) => placesAt(plan.row, `${path}.${keyOf(row)}`, drafts))];
		case "text":
			return [{ kind: "text", path }];
		default:
			return [];
	}
}
function nth<A>(items: readonly A[], at: number): A | undefined {
	return items[at % Math.max(items.length, 1)];
}
export interface World {
	readonly acts: typeof Acts.Type;
	readonly newer: Shop;
	readonly shop: Shop;
}

export function livedIn({ acts, shop }: World, from = emptyState(rules.starting())): FormState {
	const props = onScreen(shop);
	return acts.reduce((state, { nth: at, what, which }) => {
		const { drafts } = rules.reading(state, props);
		const places = placesIn(rules.plan, drafts);
		const list =
			nth(
				places.filter(({ kind }) => kind === "list"),
				which,
			)?.path ?? "";
		const row = nth(rowsIn(drafts[list]), at);
		const text =
			nth(
				places.filter(({ kind }) => kind === "text"),
				which,
			)?.path ?? "";
		switch (what) {
			case "adds":
				return addedRow(rules, state, props, list);
			case "removes":
				return row === undefined ? state : removedRow(rules, state, props, { key: keyOf(row), path: list });
			default:
				return typed(rules, state, props, { also: {}, at: null, path: text, value: what === "types" ? `${at}` : "" });
		}
	}, from);
}

export function seen(state: FormState, shop: Shop) {
	const { input, wrong } = rules.reading(state, onScreen(shop));
	return { input, wrong };
}
// No rows are no rows, whichever way a record says so.
export function sameRows(one: unknown, other: unknown): boolean {
	return Equal.equals(one ?? [], other ?? []);
}
export function everyList(world: World, holds: (state: FormState, path: string) => boolean) {
	const state = livedIn(world);
	const { drafts } = rules.reading(state, onScreen(world.shop));
	return placesIn(rules.plan, drafts)
		.filter(({ kind }) => kind === "list")
		.every(({ path }) => holds(state, path));
}

// The smallest life of a form for which this does not hold, in words, or nothing.
export function anyLife(holds: (world: World) => boolean) {
	return Effect.map(Arbitrary.checkEffect(World, holds, { runs: 200 }), Arbitrary.formatCheckFailure);
}

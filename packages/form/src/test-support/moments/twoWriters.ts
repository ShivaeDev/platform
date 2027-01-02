import { Arbitrary, Effect, Equal, Schema } from "effect";
import { propsOf } from "#test/moments/explored.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { keyOf, rowsIn } from "#ui/schema/rows.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";
import { emptyState, type FormState } from "#ui/state/form.ts";
import { formRules } from "#ui/state/formRules.ts";
import { disputedIn, keptMine, overtaken, tookTheirs } from "#ui/state/overtaken.ts";
import { receivedRow } from "#ui/state/receiving.ts";
import { addedRow, removedRow } from "#ui/state/rowEdits.ts";
import { typed } from "#ui/state/typed.ts";

const KEYS = ["a", "b.c", "1", "d"];
const Amounts = Schema.Record(Schema.String, Schema.NonEmptyString);
const rules = formRules({ name: "Form", payload: Schema.Struct({ id: Schema.String, table: Amounts }) });
const Key = Schema.Literals(KEYS);
const Held = Schema.Array(Schema.Struct({ key: Key, value: Schema.Literals(["x", "y", "z"]) })).check(Schema.isMaxLength(4));
const World = Arbitrary.schema(
	Schema.Struct({
		acts: Schema.Array(Schema.Struct({ key: Key, to: Key, what: Schema.Literals(["removes", "renames", "x", "y"]) })).check(Schema.isMaxLength(5)),
		isNamed: Schema.Boolean,
		record: Held,
		theirs: Held,
	}),
);
type World = typeof World extends Arbitrary.Arbitrary<infer A> ? A : never;

type Table = Record<string, string>;
interface Written {
	readonly after: Props;
	readonly mine: Table;
	readonly record: Table;
	readonly theirs: Table;
}

function disputed({ mine, record, theirs }: Omit<Written, "after">) {
	return KEYS.filter((key) => mine[key] !== record[key] && theirs[key] !== record[key] && mine[key] !== theirs[key]);
}
function asTable(held: World["theirs"]): Table {
	return Object.fromEntries(held.map(({ key, value }) => [key, value]));
}
function propsFor(table: Values, isNamed: boolean) {
	const props = propsOf(rules.recordIn({ id: "1", table }));
	return isNamed ? { ...props, drawn: { ...props.drawn, entries: new Map([["table", KEYS]]) } } : props;
}
type Props = ReturnType<typeof propsFor>;

interface Before {
	readonly isNamed: boolean;
	readonly mine: Table;
	readonly record: Table;
	readonly row: string | undefined;
	readonly verbs: ReadonlySet<string>;
}

function rowOf(state: FormState, props: Props, key: string) {
	const { drafts } = rules.reading(state, props);
	return rowsIn(drafts.table)
		.map(keyOf)
		.find((row) => drafts[`table.${row}.key`] === key);
}
function writes(state: FormState, props: Props, path: string, value: string) {
	return typed(rules, state, props, { also: {}, at: null, path: `table.${path}`, value });
}
function puts(state: FormState, props: Props, key: string, value: string) {
	const row = rowOf(state, props, key);
	if (row !== undefined) {
		return writes(state, props, `${row}.value`, value);
	}
	const more = addedRow(rules, state, props, "table");
	const added = rowsIn(rules.reading(more, props).drafts.table).map(keyOf).at(-1) ?? "";
	return writes(writes(more, props, `${added}.key`, key), props, `${added}.value`, value);
}
// What says the record's own value again is no change, and a key that she gave up and writes in another row is hers.
function isSkipped({ key, to, what }: World["acts"][number], { isNamed, mine, record, row, verbs }: Before): boolean {
	switch (what) {
		case "renames":
			return isNamed || !(key in mine) || to in mine || to in record || row === undefined;
		case "removes":
			return row === undefined;
		default:
			return (verbs.has("removes") && record[key] === what) || (!(key in mine) && (record[key] === what || (verbs.has("renames") && key in record)));
	}
}
function acted(props: Props, { acts, isNamed }: World, record: Table) {
	const verbs = new Set(acts.map(({ what }) => what));
	return acts.reduce(
		({ mine, state }, act) => {
			const { key, to, what } = act;
			const row = rowOf(state, props, key) ?? "";
			const { [key]: value = "", ...others } = mine;
			if (isSkipped(act, { isNamed, mine, record, row: rowOf(state, props, key), verbs })) {
				return { mine, state };
			}
			if (what === "renames") {
				return { mine: { ...others, [to]: value }, state: writes(state, props, `${row}.key`, to) };
			}
			if (what === "removes") {
				const emptied = isNamed ? writes(state, props, `${row}.value`, "") : removedRow(rules, state, props, { key: row, path: "table" });
				return { mine: others, state: emptied };
			}
			return { mine: { ...others, [key]: what }, state: puts(state, props, key, what) };
		},
		{ mine: record, state: emptyState(rules.starting()) },
	);
}

// What the form should hold for each key after both have written, where `whose` wins a key that both wrote. A row that she renamed is one answer, so
// with its old key the new one goes too.
function holds({ acts }: World, { after, mine, record, theirs }: Written, next: FormState, whose: Table) {
	const both = disputed({ mine, record, theirs });
	const asked = whose === theirs && acts.some(({ what }) => what === "renames") ? both : KEYS;
	const wanted = asked.map((key) => {
		const hers = mine[key] === record[key] ? theirs[key] : mine[key];
		return both.includes(key) ? whose[key] : hers;
	});
	const { input, wrong } = rules.reading(next, after);
	const table = valuesIn(rules.outward(input).table) ?? {};
	const held = asked.map((key) => table[key]);
	return Object.keys(wrong).length === 0 && Equal.equals(held, wanted) && overtaken(rules, next, after).length === 0;
}

function keepsBoth(world: World) {
	const [record, theirs] = [asTable(world.record), asTable(world.theirs)];
	const [before, after] = [propsFor(record, world.isNamed), propsFor(theirs, world.isNamed)];
	const { mine, state } = acted(before, world, record);
	const now = receivedRow(rules, state, after, before.row);
	const written = { after, mine, record, theirs };
	const both = disputed(written);
	if (both.length === 0) {
		return holds(world, written, now, mine);
	}
	const isAsked = overtaken(rules, now, after).length === 1 && Equal.equals(new Set(disputedIn(rules, now, after, "table")?.keys), new Set(both));
	return (
		isAsked
		&& holds(world, written, keptMine(rules, now, after, "table"), mine)
		&& holds(world, written, tookTheirs(rules, now, after, "table"), theirs)
	);
}

export const twoWriters = Effect.map(Arbitrary.checkEffect(World, keepsBoth, { runs: 2000 }), Arbitrary.formatCheckFailure);

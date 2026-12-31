import { Arbitrary, Effect, Schema } from "effect";
import { Story } from "effect/ui/testing";
import { expect, it } from "vitest";
import { ChartBehavior, Message } from "#ChartBehavior.ts";
import { Pointer } from "#FollowPointer.ts";
import { identityOf, markedAt, whereIs } from "#rowIdentity.ts";

const Change = Schema.Struct({
	at: Schema.Int.check(Schema.isBetween({ maximum: 9, minimum: 0 })),
	kind: Schema.Literals(["append", "change", "leave", "slide"]),
});
const Case = Schema.Struct({
	changes: Schema.Array(Change),
	days: Schema.Array(Schema.Literals(["1 Dec", "2 Dec"])),
	marked: Schema.Int.check(Schema.isBetween({ maximum: 9, minimum: 0 })),
});

type Row = Readonly<Record<"id" | "value", number> & { day: "1 Dec" | "2 Dec" }>;

function identitiesOf(rows: readonly Row[]) {
	return rows.map((row) => identityOf(row, row.day));
}

function changed(rows: readonly Row[], { at, kind }: typeof Change.Type, { made, own }: { readonly made: number; readonly own: Row | undefined }) {
	return {
		append: () => [...rows, { day: "2 Dec" as const, id: made, value: made }],
		change: () => rows.map((row, index) => (index === at && row.id === own?.id ? { ...row, value: made } : row)),
		leave: () => rows.filter((_, index) => index !== at),
		slide: () => rows.slice(1),
	}[kind]();
}

function staysOnItsRow({ changes, days, marked }: typeof Case.Type) {
	let rows: readonly Row[] = days.map((day, id) => ({ day, id, value: id }));
	const own = rows[marked];
	const mark = markedAt(identitiesOf(rows), marked, null);
	function found(some: readonly Row[]) {
		return some[whereIs(identitiesOf(some), mark) ?? -1];
	}
	return changes.every((change, step) => {
		rows = changed(rows, change, { made: 100 + step, own });
		const kept = rows.find(({ id, value }) => id === own?.id && value === own.value);
		if (kept !== undefined && found(rows.toReversed()) !== kept) {
			return false;
		}
		// Was it the newest of its day, then a later run of that day cannot be told from the row itself, changed.
		const newest = mark?.after.length === 0;
		const now = found(rows);
		return now === undefined || now.id === own?.id || (newest && now.day === own?.day);
	});
}

it("a mark is on the row that a person marked, or on none", () => {
	const checked = Effect.runSync(Arbitrary.checkEffect(Arbitrary.schema(Case), staysOnItsRow, { runs: 3000 }));
	expect(Arbitrary.formatCheckFailure(checked)).toBeUndefined();
});

it("whatever a hand does, the mark is on a row", () => {
	const rows = ["a", "b", "b", "c"].map((name, value) => identityOf({ name, value }, name));
	const spots = [-1, 0.5, 2].map((share) => ({ across: share, down: share }));
	const explored = Story.explore(
		ChartBehavior,
		{ kept: 1, rows, sideways: false, stops: [0, 0.5, 0.5, 1] },
		{
			depth: 8,
			invariant: ({ model: { marked } }) => marked === null || rows[marked.index]?.name === marked.name,
			messages: [
				Message.BlurredChart(),
				Message.ClickedMark({ name: "V" }),
				Message.FocusedPlot(),
				Pointer.LeftPointer(),
				...[0, 3].map((index) => Message.PressedKey({ index })),
				...spots.flatMap((spot) => [
					Pointer.MovedPointer(spot),
					Pointer.ReleasedPointer({ ...spot, still: true }),
					Pointer.ReleasedPointer({ ...spot, still: false }),
				]),
			],
		},
	);
	expect(explored.closed).toBe(true);
});

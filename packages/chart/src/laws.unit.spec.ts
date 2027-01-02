import { Arbitrary, Effect, Schema } from "effect";
import { describe, expect, it } from "vitest";
import type { Mark, Marks } from "#Marks.ts";
import { readChart } from "#readChart.ts";
import { readingsOf } from "#readings.ts";
import { valueScale } from "#valueScale.ts";

const whole = Schema.Int.check(Schema.isBetween({ maximum: 5000, minimum: -5000 }));
const Amount = Schema.NullOr(whole);
const Row = Schema.Struct({ a: Amount, at: whole, b: Amount, c: Amount });
type Row = typeof Row.Type;
const Case = Schema.Struct({
	decimals: Schema.Literals([1, 7, 1000]),
	kinds: Schema.Tuple([
		Schema.Literals(["area", "bar", "dots", "line"]),
		Schema.Literals(["area", "bar", "dots", "line"]),
		Schema.Literals(["band", "line"]),
	]),
	placed: Schema.Boolean,
	rows: Schema.Array(Row),
	zero: Schema.Boolean,
});
type Case = typeof Case.Type;

function holds(law: (given: Case) => boolean) {
	const checked = Effect.runSync(Arbitrary.checkEffect(Arbitrary.schema(Case), law, { runs: 500 }));
	expect(Arbitrary.formatCheckFailure(checked)).toBeUndefined();
}

function draws({ decimals, kinds: [first, second, third] }: Pick<Case, "decimals" | "kinds">) {
	function amount(field: "a" | "b" | "c") {
		return (row: Row) => (row[field] === null ? null : row[field] / decimals);
	}
	return (draw: Marks<Row, true, never, false, never>): readonly Mark<Row, number>[] => [
		draw[first]("a", amount("a")),
		draw[second]("b", amount("b")),
		third === "band" ? draw.band("c", (row) => [amount("c")(row), amount("a")(row)]) : draw.line("c", amount("c")),
	];
}
function drawn(given: Case, rows = given.rows) {
	const chart = readChart(rows, { at: given.placed ? ({ at }) => at : undefined, x: ({ at }) => `${at}` }, draws(given));
	const starts = chart.marks.some(({ kind }) => kind === "area" || kind === "bar");
	const scale = valueScale(
		chart.marks.flatMap(({ spans }) => spans.flatMap((span) => (span ? [span.from, span.to] : []))),
		{ zero: given.zero || starts },
	);
	return { ...chart, scale };
}
function heights(given: Case) {
	const { marks, scale } = drawn(given);
	return marks.flatMap((mark) => mark.spans.map((span) => span && { from: scale.at(span.from), mark, to: scale.at(span.to) }));
}
function inside(share: number) {
	return share >= -1e-9 && share <= 1 + 1e-9;
}

describe("whatever the rows and the marks", () => {
	it("every point lies in the plot", () =>
		holds(
			(given) => heights(given).every((each) => each === undefined || (inside(each.from) && inside(each.to))) && drawn(given).stops.every(inside),
		));

	it("a greater value stands higher", () =>
		holds((given) => {
			const { at } = drawn(given).scale;
			const values = given.rows.flatMap(({ a, b }) => (a === null || b === null ? [] : [[a / given.decimals, b / given.decimals] as const]));
			return values.every(([a, b]) => Math.sign(a - b) === Math.sign(at(a) - at(b)));
		}));

	it("a bar and an area start at zero, on the axis", () =>
		holds((given) =>
			heights(given).every(
				(each) => each === undefined || !["area", "bar"].includes(each.mark.kind) || Math.abs(each.from - drawn(given).scale.at(0)) < 1e-9,
			),
		));

	it("ticks are evenly spaced from one end of the axis to the other", () =>
		holds((given) => {
			const { at, ticks } = drawn(given).scale;
			return ticks.length > 1 && ticks.length < 12 && ticks.every((tick, index) => Math.abs(at(tick) - index / (ticks.length - 1)) < 1e-6);
		}));

	it("rows stand in the order of their place", () =>
		holds((given) => drawn(given).stops.every((stop, index, all) => index === 0 || stop >= (all[index - 1] ?? 0))));

	it("taking a value away moves no other", () =>
		holds((given) => {
			const without = given.rows.map((row, index) => (index === 0 ? { ...row, b: null } : row));
			const [before, after] = [drawn(given), drawn(given, without)];
			// A bar whose last value goes takes its place on the axis along.
			const same = before.marks.length === after.marks.length;
			return (
				!same
				|| (JSON.stringify(before.stops) === JSON.stringify(after.stops)
					&& before.marks.every(({ name, spans }, place) => name === "b" || JSON.stringify(spans) === JSON.stringify(after.marks[place]?.spans)))
			);
		}));

	it("what is read of a row is what is drawn in it", () =>
		holds((given) => {
			const { marks, rows } = drawn(given);
			return rows.every((_, index) => {
				const read = readingsOf(index, marks, { to: " – ", words: String }).flatMap(({ mark, words }) =>
					words === "no value" ? [] : [[mark.name, words]],
				);
				const seen = marks.flatMap(({ kind, name, spans }) => {
					const span = spans[index];
					return span ? [[name, kind === "band" ? `${span.from} – ${span.to}` : `${span.to}`]] : [];
				});
				return JSON.stringify(read) === JSON.stringify(seen);
			});
		}));

	it("a line joins every value it has, once and in order", () =>
		holds((given) =>
			drawn(given).lines.every(({ mark, runs }) => {
				const joined = runs.flat().map(({ row }) => row);
				return JSON.stringify(joined) === JSON.stringify(mark.spans.flatMap((span, row) => (span ? [row] : [])));
			}),
		));
});

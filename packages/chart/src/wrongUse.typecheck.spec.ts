import { type Brand, Duration, Redacted, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Chart } from "#Chart.ts";

interface Run {
	readonly at: Date;
	readonly ms: number;
	readonly name: string;
	readonly waited: number | null;
}
const RUNS: readonly Run[] = [{ at: new Date(0), ms: 12, name: "Lint", waited: null }];
declare const FEES: readonly { readonly fee: Brand.Branded<number, "@shivaedev/money/Cents">; readonly name: string }[];
const DAYS = [{ day: "Mon", ms: 3 }];
const SECRETS = [{ name: "Mon", secret: Redacted.make("no"), weight: Redacted.make(80) }];
const Message = UiSchema.TaggedEnum({ Picked: { name: Schema.String } });
const Other = UiSchema.TaggedEnum({ Dropped: { name: Schema.String } });

// Reads less than a row, so it fits every row that has it.
function took({ ms }: { readonly ms: number }) {
	return ms;
}

export const Wrong = Html.component({ message: Message, model: Schema.Null, name: "Wrong" }).make({
	init: () => null,
	update: { Picked: () => null },
	view: (h) => {
		function x({ name }: { readonly name: string }) {
			return name;
		}
		return h.main(
			// @ts-expect-error A chart says what it shows.
			Chart(h, RUNS, { x }, ({ line }) => [line.ms("Time")]),
			// @ts-expect-error A moment needs words.
			Chart(h, RUNS, { label: "Time", x: ({ at }) => at }, ({ line }) => [line.ms("Time")]),
			// @ts-expect-error The options have no such name.
			Chart(h, RUNS, { label: "Time", sidewys: true, x }, ({ bar }) => [bar.ms("Time")]),
			// @ts-expect-error The page does not know this message.
			Chart(h, RUNS, { label: "Time", onPick: ({ name }) => Other.Dropped({ name }), x }, ({ line }) => [line.ms("Time")]),
			Chart(h, RUNS, { label: "Time", x }, ({ area, band, bar, line }) => [
				// @ts-expect-error The rows have no such field.
				line.took("Time"),
				// @ts-expect-error Not when it is read either.
				line("Time", (run) => run.took),
				// @ts-expect-error A moment is not an amount.
				line.at("Time"),
				// @ts-expect-error A name is not an amount, though every function has one.
				bar.name("Time"),
				// @ts-expect-error Only a line can be dashed.
				bar.ms("Time", { dashed: true }),
				// @ts-expect-error An area is not dashed.
				area.ms("Time", { dashed: true }),
				// @ts-expect-error Only a line can be stepped.
				area.ms("Time", { step: true }),
				// @ts-expect-error A band neither.
				band("Usual", ({ ms }) => [0, ms], { step: true }),
				// @ts-expect-error A band has two edges.
				band("Usual", ({ ms }) => ms),
				// @ts-expect-error A band is not measured.
				band("Usual", () => [1, 2], { unfinished: () => true }),
				// @ts-expect-error Whether, and not how far.
				bar.ms("Time", { unfinished: ({ ms }) => ms }),
			]),
			// @ts-expect-error A moment is no amount when it is read either.
			Chart(h, RUNS, { label: "Time", x }, ({ line }) => [line("Time", ({ at }) => at)]),
			// @ts-expect-error Nor is what nobody has looked at.
			Chart(h, RUNS, { label: "Time", x }, ({ line }) => [line("Time", ({ ms }): unknown => ms)]),
			// @ts-expect-error Nor between two that are amounts.
			Chart(h, RUNS, { label: "Time", x }, ({ line }) => [line.ms("Time"), line("Time", ({ at }) => at), line("Slow", ({ ms }) => ms > 9 && ms)]),
			// @ts-expect-error A builder that nobody called draws nothing.
			Chart(h, RUNS, { label: "Time", x }, ({ line }) => [line.ms]),
			// @ts-expect-error Nor does a row that has a name.
			Chart(h, RUNS, { label: "Time", x }, () => RUNS),
			// @ts-expect-error Cents would read as a hundred times the amount.
			Chart(h, FEES, { label: "Fees", x }, ({ bar }) => [bar.fee("Fee")]),
			// @ts-expect-error Also when they are read.
			Chart(h, FEES, { label: "Fees", x }, ({ line }) => [line("Fee", ({ fee }) => fee)]),
			Chart(h, FEES, { label: "Fees", words: (cents) => `€${cents / 100}`, x }, ({ bar, line }) => [
				bar.fee("Fee"),
				line("Fee", ({ fee }) => fee),
				line("Goal", () => 500),
			]),
			// @ts-expect-error A secret is not drawn.
			Chart(h, SECRETS, { label: "Weight", x }, ({ line }) => [line.weight("Weight")]),
			// @ts-expect-error Nor does it name a row.
			Chart(h, SECRETS, { label: "Weight", x: ({ secret }) => secret }, ({ line }) => [line("One", () => 1)]),
			// @ts-expect-error Nor is it a detail.
			Chart(h, SECRETS, { details: ({ secret }) => secret, label: "Weight", x }, ({ line }) => [line("One", () => 1)]),
			// @ts-expect-error A bar cannot leave out zero.
			Chart(h, RUNS, { label: "Time", x, zero: false }, ({ bar }) => [bar.ms("Time")]),
			// @ts-expect-error Nor can an area.
			Chart(h, RUNS, { label: "Time", x, zero: false }, ({ area }) => [area("Time", ({ ms }) => ms)]),
			// @ts-expect-error Bars have no place of their own.
			Chart(h, RUNS, { at: ({ at }) => at, label: "Time", x }, ({ bar }) => [bar.ms("Time")]),
			// @ts-expect-error Lines do not lie sideways.
			Chart(h, RUNS, { label: "Time", sideways: true, x }, ({ line }) => [line.ms("Time")]),
			// @ts-expect-error Time and a number do not share an axis.
			Chart(h, RUNS, { label: "Time", x }, ({ line }) => [line("Time", ({ ms }) => Duration.millis(ms)), line.ms("Milliseconds")]),
			// @ts-expect-error Nor one mark.
			Chart(h, RUNS, { label: "Time", x }, ({ line }) => [line("Time", ({ ms }) => (ms > 2 ? Duration.millis(ms) : ms))]),
			// @ts-expect-error A bar begins in what it measures.
			Chart(h, RUNS, { label: "Time", x }, ({ bar }) => [bar("Time", ({ ms }) => [ms, Duration.millis(ms)])]),
			// @ts-expect-error And it has two ends, not three.
			Chart(h, RUNS, { label: "Time", x }, ({ bar }) => [bar("Time", ({ ms }) => [ms, ms, ms])]),
			// @ts-expect-error A line has no begin.
			Chart(h, RUNS, { label: "Time", x }, ({ line }) => [line("Time", ({ ms }) => [0, ms])]),
			Chart(h, RUNS, { label: "Time", x }, ({ bar }) => [
				bar("Time", ({ ms }) => [ms, ms * 2]),
				bar("Waited", ({ waited }) => waited !== null && [0, waited]),
				bar("Wait", ({ waited }) => [0, waited], { unfinished: ({ waited }) => waited === null }),
			]),
			Chart(h, RUNS, { label: "Time", x, zero: RUNS.length > 1 }, ({ bar }) => [bar.ms("Time")]),
			Chart(h, RUNS, { label: "Time", onPick: ({ name }) => Message.Picked({ name }), picked: ({ name }) => name === "Lint", x }, ({ line }) => [
				...["Time"].map((name) => line(name, ({ ms }) => ms)),
				line("Time", took),
				line("Slow", ({ ms }) => ms > 10 && ms),
				line.waited("Waited", { dashed: true }),
				RUNS.length > 9 && line("Limit", () => 60),
			]),
			Chart(h, DAYS, { label: "Time", sideways: false, x: ({ day }) => day, zero: true }, ({ bar, line }) => [
				bar("Time", took),
				line("Goal", () => 2),
			]),
		);
	},
});

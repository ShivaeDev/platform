import { DateTime, Duration, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Table } from "#Table.ts";

const Pressed = UiSchema.TaggedEnum({ Pressed: {} });
const Retries = Html.component({ message: Pressed, model: Schema.Int, name: "Retries" }).make({
	init: () => 0,
	update: { Pressed: ({ model }) => model + 1 },
	view: (h, times) => h.button.attr("type", "button").on("click", Pressed.Pressed()).children(`Retried ${times}`),
});

const STATES = { failure: "Failed", success: "Passed", waiting: "Waits for you" };
interface Run {
	readonly at: string;
	readonly job: string;
	readonly minutes: number;
	readonly state: keyof typeof STATES;
	readonly tags: readonly string[];
}
const RUNS: readonly Run[] = [
	{ at: "2026-12-30", job: "lint", minutes: 95, state: "waiting", tags: ["nightly"] },
	{ at: "2026-12-09", job: "lint", minutes: 4, state: "success", tags: [] },
	{ at: "2026-12-11", job: "tests", minutes: 12, state: "failure", tags: ["nightly", "slow"] },
];
const Message = UiSchema.TaggedEnum({ Shown: { days: Schema.Int } });

// The runs have no id, and two of them the same name.
export const RunsPage = Html.component({ message: Message, model: Schema.Int, name: "RunsPage" }).make({
	init: () => 30,
	update: { Shown: (_, { days }) => days },
	view: (h, days) => {
		const runs = (days === 0 ? [] : RUNS).map((run) => ({ ...run, at: DateTime.makeUnsafe(run.at), took: Duration.minutes(run.minutes) }));
		return h.section(
			[0, 7].map((next) =>
				h.button
					.key(`${next}`)
					.attr("type", "button")
					.on("click", Message.Shown({ days: next }))
					.children(`Last ${next} days`),
			),
			Table(h, runs, { empty: "Nothing ran.", label: "Runs" }, (column) => [
				column.job("Job"),
				column.at("Started", DateTime.formatIsoDateUtc),
				column.took(`Took (${days} days)`, (took) => Duration.format(took)),
				column.state("State", (state) => h.b(STATES[state])),
				column.tags("Tags", { filters: true, none: "No tags" }),
				column("Again", () => Retries(h, {})),
				column("Again", ({ minutes }) => minutes),
			]),
			Table(h, runs, { label: "Broken" }, (column) => [
				column("Job", (): string => {
					throw new Error("The page has a fault");
				}),
			]),
		);
	},
});

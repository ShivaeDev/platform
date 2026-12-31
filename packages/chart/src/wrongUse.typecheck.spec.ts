import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { BarChart } from "#BarChart.ts";
import { LineChart } from "#LineChart.ts";

const RUNS = [{ at: new Date(0), ms: 12, name: "Lint" }];
const Message = UiSchema.TaggedEnum({ Picked: { name: Schema.String } });
const Other = UiSchema.TaggedEnum({ Dropped: { name: Schema.String } });

export const Wrong = Html.component({ message: Message, model: Schema.Null, name: "Wrong" }).make({
	init: () => null,
	update: { Picked: () => null },
	view: (h) => {
		const time = { name: "Time", value: ({ ms }: { readonly ms: number }) => ms };
		return h.main(
			// @ts-expect-error A chart says what it shows.
			LineChart(h, RUNS, { series: [time], x: ({ name }) => name }),
			// @ts-expect-error The rows have no such field.
			LineChart(h, RUNS, { label: "Time", series: [{ name: "Time", value: ({ took }) => took }], x: ({ name }) => name }),
			// @ts-expect-error A moment needs words.
			LineChart(h, RUNS, { label: "Time", series: [time], x: ({ at }) => at }),
			// @ts-expect-error Only a line can be dashed.
			BarChart(h, RUNS, { label: "Time", series: [{ ...time, dashed: true }], x: ({ name }) => name }),
			// @ts-expect-error The page does not know this message.
			BarChart(h, RUNS, { label: "Time", onPick: ({ name }) => Other.Dropped({ name }), series: [time], x: ({ name }) => name }),
			LineChart(h, RUNS, {
				label: "Time",
				onPick: ({ name }) => Message.Picked({ name }),
				series: ["Time"].map((name) => ({ name, value: ({ ms }) => ms })),
				x: ({ name }) => name,
			}),
		);
	},
});

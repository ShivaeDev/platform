import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { AreaChart } from "#AreaChart.ts";
import { BarChart } from "#BarChart.ts";
import { LineChart } from "#LineChart.ts";
import { Sparkline } from "#Sparkline.ts";

const Message = UiSchema.TaggedEnum({ Picked: { day: Schema.String }, Walked: { steps: Schema.Number } });

const WEEK = [
	{ by: "Bus", car: 4, day: "Mon", steps: 4000, train: 12 },
	{ by: "Foot", car: null, day: "Tue", steps: 9000, train: 20 },
	{ by: "Bus", car: 6, day: "Wed", steps: null, train: 8 },
	{ by: "Foot", car: 2, day: "Thu", steps: 7000, train: 16 },
];

const JOBS = [
	{ began: 0, name: "Lint", ran: 48, waited: 4 },
	{ began: 2, name: "Unit tests", ran: 131, waited: 9 },
	{ began: 60, name: "Publish the packages", ran: 40, waited: 0 },
];

function seconds(value: number) {
	return value < 60 ? `${value}s` : `${Math.round((value / 60) * 10) / 10}m`;
}

export const ChartsPage = Html.component({
	message: Message,
	model: Schema.Struct({ extra: Schema.Array(Schema.Number), picked: Schema.String }),
	name: "ChartsPage",
}).make({
	init: () => ({ extra: [], picked: "" }),
	update: {
		Picked: ($, { day }) => $.evolve({ picked: day }),
		Walked: ($, { steps }) => $.evolve({ extra: [...$.model.extra, steps] }),
	},
	view: (h, { extra, picked }) => {
		const walked = [...WEEK, ...extra.map((steps, index) => ({ by: "Foot", car: 0, day: `Day ${index + 5}`, steps, train: 0 }))];
		return h.main(
			h.h1(picked === "" ? "This week" : picked),
			h.button
				.attr("type", "button")
				.on("click", Message.Walked({ steps: 12_000 }))
				.children("Walk"),
			h.section(
				LineChart(h, walked, {
					href: ({ day }) => `/days/${day}`,
					key: "steps",
					label: "Steps this week",
					onPick: ({ day }) => Message.Picked({ day }),
					series: [{ name: "Steps", value: ({ steps }) => steps }],
					x: ({ day }) => day,
				}),
			),
			h.section(
				BarChart(h, WEEK, {
					key: "kilometres",
					label: "Kilometres this week",
					series: [
						{ name: "By train", value: ({ train }) => train },
						{ name: "By car", value: ({ car }) => car },
					],
					words: (value) => `${value} km`,
					x: ({ day }) => day,
				}),
			),
			h.section(
				BarChart(h, WEEK, {
					key: "all-kilometres",
					label: "All kilometres this week",
					series: [
						{ name: "Train", value: ({ train }) => train },
						{ name: "Car", value: ({ car }) => car },
					],
					stacked: true,
					tip: ({ by, day }) => [h.b(day), h.p(`Mostly by ${by.toLowerCase()}`)],
					x: ({ day }) => day,
				}),
			),
			h.section(
				BarChart(h, JOBS, {
					key: "jobs",
					label: "Jobs of the run",
					series: [
						{ color: "var(--quiet)", name: "Waited", value: ({ waited }) => waited },
						{ name: "Ran", value: ({ ran }) => ran },
					],
					sideways: true,
					stacked: true,
					start: ({ began }) => began,
					steps: [15, 30, 60, 120],
					words: seconds,
					x: ({ name }) => name,
				}),
			),
			h.section(
				AreaChart(h, WEEK, {
					key: "stacked",
					label: "Kilometres, stacked",
					series: [
						{ name: "Train", value: ({ train }) => train },
						{ name: "Car", value: ({ car }) => car },
					],
					stacked: true,
					x: ({ day }) => day,
				}),
			),
			h.section(
				LineChart(
					h,
					[80.2, 80.6, 80.1, 79.4, 79.9, 79.2, 78.8, 78.9].map((weight, index) => ({ at: index * index, weight })),
					{
						at: ({ at }) => at,
						curve: "smooth",
						fit: true,
						key: "weight",
						label: "Weight",
						points: "both",
						series: [
							{ name: "Weight", value: ({ weight }) => weight },
							{ dashed: true, name: "Goal", value: () => 79 },
						],
						words: (value) => `${value.toFixed(1)} kg`,
						x: ({ at }) => `Day ${at}`,
					},
				),
			),
			h.p("Coverage ", Sparkline(h, [3, 5, 4, 6, 8, 7, 9]), " 94%"),
		);
	},
});

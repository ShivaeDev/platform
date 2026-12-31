import { Duration, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Chart } from "#Chart.ts";
import { Sparkline } from "#Sparkline.ts";

const Message = UiSchema.TaggedEnum({ Broke: {}, Picked: { day: Schema.String }, Walked: { steps: Schema.Number } });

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

export const ChartsPage = Html.component({
	message: Message,
	model: Schema.Struct({ broken: Schema.Boolean, extra: Schema.Array(Schema.Number), picked: Schema.String }),
	name: "ChartsPage",
}).make({
	init: () => ({ broken: false, extra: [], picked: "" }),
	update: {
		Broke: ($) => $.evolve({ broken: (broken) => !broken }),
		Picked: ($, { day }) => $.evolve({ picked: day }),
		Walked: ($, { steps }) => $.evolve({ extra: [...$.model.extra, steps] }),
	},
	view: (h, { broken, extra, picked }) => {
		function inKilometres(value: number) {
			if (broken) {
				throw new Error("The page has no words for this");
			}
			return `${value} km`;
		}
		const walked = [...WEEK, ...extra.map((steps, index) => ({ by: "Foot", car: 0, day: `Day ${index + 5}`, steps, train: 0 }))];
		return h.main(
			h.h1(picked === "" ? "This week" : picked),
			h.button
				.attr("type", "button")
				.on("click", Message.Walked({ steps: 12_000 }))
				.children("Walk"),
			h.button.attr("type", "button").on("click", Message.Broke()).children("Break or mend"),
			h.section(
				Chart(
					h,
					walked,
					{ href: ({ day }) => `/days/${day}`, label: "Steps this week", onPick: ({ day }) => Message.Picked({ day }), x: ({ day }) => day },
					({ line }) => [line.steps("Steps", { unfinished: ({ day }) => day.startsWith("Day") })],
				),
			),
			h.section(
				Chart(h, WEEK, { label: "Kilometres this week", words: inKilometres, x: ({ day }) => day }, ({ bar }) => [
					bar.train("By train"),
					bar.car("By car"),
				]),
			),
			h.section(
				Chart(
					h,
					WEEK,
					{
						details: ({ by }) => h.p(`Mostly by ${by.toLowerCase()}`),
						label: "All kilometres this week",
						x: ({ day }) => day,
					},
					({ bar }) => [bar.train("Train"), bar.car("Car")],
				),
			),
			h.section(
				Chart(
					h,
					JOBS,
					{
						label: "Jobs of the run",
						sideways: true,
						x: ({ name }) => name,
					},
					({ bar }) => [
						bar("Waited", ({ began, waited }) => [Duration.seconds(began), Duration.seconds(began + waited)], { color: "var(--quiet)" }),
						bar("Ran", ({ began, ran, waited }) => [Duration.seconds(began + waited), Duration.seconds(began + waited + ran)]),
					],
				),
			),
			h.section(
				Chart(
					h,
					[80.2, 80.6, 80.1, 79.4, 79.9, 79.2, 78.8, 78.9].map((weight, index) => ({ at: index * index, weight })),
					{ at: ({ at }) => at, label: "Weight", words: (value) => `${value.toFixed(1)} kg`, x: ({ at }) => `Day ${at}`, zero: false },
					({ line }) => [line.weight("Weight"), line("Goal", () => 79, { dashed: true })],
				),
			),
			h.p("Coverage ", Sparkline(h, [3, 5, 4, 6, 8, 7, 9]), " 94%"),
		);
	},
});

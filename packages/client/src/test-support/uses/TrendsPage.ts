// Marginalia, trends: src/client/trends/useTrendDays.ts. What a coach may not see is never asked for. The days stay while another span is on its way.
import { identity, Schema } from "effect";
import { page } from "@shivaedev/client/ui/page.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { Choices } from "@shivaedev/kit/Choices.ts";
import { api } from "#test/uses/api/api.ts";

const Grant = Schema.Literals(["off", "see"]);
const SPANS = [
	[7, "Week"],
	[30, "Month"],
] as const;

const Trends = part("Trends", {
	props: { access: Schema.Struct({ body: Grant, food: Grant }) },
	queries: ({ access, span }) => ({
		body: access.body === "off" ? null : api.body.days.query({ span }),
		food: access.food === "off" ? null : api.food.days.query({ span }),
	}),
	state: { span: identity<7 | 30>(7) },
	view: (h, { body, food, refreshing, set, span }) => [
		Choices(h, "Span", SPANS, { onPick: (picked) => set({ span: picked }), value: span }),
		h.section.attr("aria-busy", `${refreshing}`).children(body !== null && h.p(`${body.kilos} kg`), food !== null && h.p(`${food.kcal} kcal`)),
	],
});

export const TrendsPage = page("/trends", {
	title: "Trends",
	view: (h, { title }) => h.main(h.h1(title), Trends(h, { access: { body: "off", food: "see" } })),
	who: "signedIn",
});

import type { Html } from "effect/ui/html";
import { BarChart } from "@shivaedev/chart/BarChart.ts";
import { Card } from "@shivaedev/kit/Card.ts";
import { amountText } from "#client/amountText.ts";
import { dayText } from "#client/dayText.ts";

export function dayChart<M>(h: Html.H<M>, title: string, days: readonly { readonly day: string; readonly value: number }[]) {
	return Card(h, { description: "last 30 days", title }).children(
		BarChart(h, days, {
			key: title,
			label: title,
			series: [{ name: title, value: ({ value }) => value }],
			words: amountText,
			x: ({ day }) => dayText(day),
		}).class("h-40"),
	);
}

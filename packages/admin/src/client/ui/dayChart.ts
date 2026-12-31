import type { Html } from "effect/ui/html";
import { Chart } from "@shivaedev/chart/Chart.ts";
import { Card } from "@shivaedev/kit/Card.ts";
import { amountText } from "#client/amountText.ts";
import { dayText } from "#client/dayText.ts";

export function dayChart<M>(h: Html.H<M>, title: string, days: readonly { readonly day: string; readonly value: number }[]) {
	return Card(h, title, { description: "last 30 days" }).children(
		Chart(h, days, { label: title, words: amountText, x: ({ day }) => dayText(day) }, ({ bar }) => [bar.value(title)]).class("h-40"),
	);
}

import type { Html } from "effect/ui/html";
import { page } from "@shivaedev/client/ui/page.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { api } from "#client/api.ts";
import { ReadStatistics } from "#ReadStatistics.ts";

function count<M>(h: Html.H<M>, label: string, value: number) {
	return h.div
		.key(label)
		.class("bg-card rounded-lg border p-4")
		.children(
			h.dt.class("text-muted-foreground text-sm").children(label),
			h.dd.class("mt-1 text-2xl font-semibold tabular-nums").children(`${value}`),
		);
}

export const StatisticsPage = page("/admin/notes", {
	queries: () => ({ counts: api.adminNotes.statistics.query() }),
	title: "Note statistics",
	view: (h, { counts, refresh, refreshing }) =>
		h.section
			.class("space-y-4")
			.attr("aria-label", "Note statistics")
			.children(
				h.p.class("text-muted-foreground").children("Across all app users. Notes awaiting word counts remain pending until the worker completes."),
				Button(h, "Refresh", { disabled: refreshing, variant: "outline" }).on("click", refresh),
				h.dl
					.class("grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5")
					.children(
						Object.entries({ Notes: counts.notes, "Pending counts": counts.pending, Words: counts.words }).map(([label, value]) =>
							count(h, label, value),
						),
					),
			),
	who: ReadStatistics,
});

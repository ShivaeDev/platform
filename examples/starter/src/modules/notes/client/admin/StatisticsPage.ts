import { page } from "@shivaedev/client/ui/page.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Figures } from "@shivaedev/kit/Figures.ts";
import { api } from "#client/api.ts";
import { ReadStatistics } from "#ReadStatistics.ts";

export const StatisticsPage = page("/admin/notes", {
	queries: () => ({ counts: api.adminNotes.statistics.query() }),
	title: "Note statistics",
	view: (h, { counts, refresh, refreshing }) => [
		h.p("Across everyone's notes. A note is pending until its words are counted."),
		Button(h, "Refresh", { disabled: refreshing, variant: "outline" }).on("click", refresh),
		Figures(h, [
			["Notes", counts.notes],
			["Pending counts", counts.pending],
			["Words", counts.words],
		]),
	],
	who: ReadStatistics,
});

import { identity, Option } from "effect";
import { part } from "@shivaedev/client/ui/part.ts";
import { EmptyState } from "@shivaedev/kit/EmptyState.ts";
import { Timestamp } from "@shivaedev/kit/Timestamp.ts";
import { Table } from "@shivaedev/table/Table.ts";
import { timeLeftText } from "#client/timeLeftText.ts";
import { partHeading } from "#client/ui/jobs/partHeading.ts";
import { QUEUE_REJECTIONS } from "#client/ui/jobs/queueFailures.ts";
import { pager } from "#client/ui/pager.ts";
import { RegisteredQueue } from "#jobs/entry.ts";
import { JobsPage } from "#jobs/Page.ts";

export const Running = part("AdminJobs-running", {
	contract: JobsPage.contract,
	props: { queue: RegisteredQueue },
	queries: ({ api, cursors, queue: { name: queue } }) => {
		const cursor = cursors.at(-1);
		return { page: api.running.query({ limit: 10, queue, ...(cursor === undefined ? {} : { cursor }) }) };
	},
	rejections: QUEUE_REJECTIONS,
	state: { cursors: identity<readonly string[]>([]) },
	view: (h, { cursors, page, refresh, refreshing, set }) =>
		h.section
			.class("min-w-0 space-y-4")
			.attr("aria-label", "Job list")
			.children(
				partHeading(h, "Running", { refresh, refreshing }),
				Table(
					h,
					page.jobs,
					{
						empty: EmptyState(h, "No running jobs.", { description: "A job shows up here while it runs." }),
						label: "Running jobs and their deadlines",
						sorts: false,
					},
					(column) => [
						column.id("Job", (id) => h.span.class("font-mono text-xs").children(id)),
						column.queue("Queue"),
						column.attempt("Attempt"),
						column.startedOn("Started", (at) => Timestamp(h, at)),
						column.deadline("Deadline", (at) => Timestamp(h, at)),
						column.timeLeft("Time left", timeLeftText),
					],
				),
				pager(h, {
					label: "Job pages",
					next: Option.getOrUndefined(Option.map(page.next, (cursor) => set({ cursors: [...cursors, cursor] }))),
					page: cursors.length + 1,
					previous: cursors.length === 0 ? undefined : set({ cursors: cursors.slice(0, -1) }),
					refreshing,
				}),
			),
});

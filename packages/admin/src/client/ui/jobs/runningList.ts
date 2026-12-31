import { Option } from "effect";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { EmptyState } from "@shivaedev/kit/EmptyState.ts";
import { Table } from "@shivaedev/table/Table.ts";
import { timeLeftText } from "#client/timeLeftText.ts";
import { ListEvents, type Listed } from "#client/ui/jobs/list.ts";
import { partHeading } from "#client/ui/jobs/partHeading.ts";
import { type JobsClient, QUEUE_FAILURES } from "#client/ui/jobs/queueFailures.ts";
import { pager } from "#client/ui/pager.ts";
import { timestamp } from "#client/ui/timestamp.ts";

export function runningList(jobs: JobsClient) {
	return queryView({
		events: ListEvents,
		failures: QUEUE_FAILURES,
		name: "AdminJobs-running",
		queries: ({ cursors, queue: { name: queue } }: Listed) => {
			const cursor = cursors.at(-1);
			return { page: jobs.running.query({ limit: 10, queue, ...(cursor === undefined ? {} : { cursor }) }) };
		},
		view: (h, { page }, { props: { cursors }, ...reading }) =>
			h.div.class("min-w-0 space-y-4").children(
				partHeading(h, "Running", reading),
				Table(
					h,
					page.jobs,
					{
						empty: EmptyState(h, { description: "A job shows up here while it runs.", title: "No running jobs." }),
						label: "Running jobs and their deadlines",
						sorts: false,
					},
					(column) => [
						column.id("Job", (id) => h.span.class("font-mono text-xs").children(id)),
						column.queue("Queue"),
						column.attempt("Attempt"),
						column.startedOn("Started", (at) => timestamp(h, at)),
						column.deadline("Deadline", (at) => timestamp(h, at)),
						column.timeLeft("Time left", timeLeftText),
					],
				),
				pager(h, {
					label: "Job pages",
					next: Option.getOrUndefined(Option.map(page.next, (cursor) => ListEvents.WentOn({ cursor }))),
					page: cursors.length + 1,
					previous: cursors.length === 0 ? undefined : ListEvents.WentBack(),
					refreshing: reading.refreshing,
				}),
			),
	});
}

import { type DateTime, Option, Schema } from "effect";
import { UiSchema } from "effect/ui";
import type { Html } from "effect/ui/html";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { EmptyState } from "@shivaedev/kit/EmptyState.ts";
import { Table } from "@shivaedev/table/Table.ts";
import type { AdminJob } from "#client/AdminJob.ts";
import { failureOf, reasonOf } from "#client/jobFailure.ts";
import { subjectValue } from "#client/subjectValue.ts";
import { partHeading } from "#client/ui/jobs/partHeading.ts";
import { type JobsClient, QUEUE_FAILURES } from "#client/ui/jobs/queueFailures.ts";
import { jobRecord } from "#client/ui/jobs/record.ts";
import { pager } from "#client/ui/pager.ts";
import { timestamp } from "#client/ui/timestamp.ts";
import type { RegisteredQueue } from "#jobs/entry.ts";

export const ListEvents = UiSchema.TaggedEnum({ Picked: { id: Schema.String }, WentBack: {}, WentOn: { cursor: Schema.String } });

export interface Listed {
	readonly cursors: readonly string[];
	readonly picked: string | null;
	readonly queue: RegisteredQueue;
}

const WORDS = {
	deadLettered: {
		empty: "No kept copies.",
		explained: "When a job has used up its tries, a copy of it stays here until the job succeeds.",
		title: "Kept copies",
	},
	failed: { empty: "No failed jobs.", explained: "A job that fails waits here for another try.", title: "Failed" },
};

function openButton<M>(h: Html.H<M>, at: DateTime.Utc, { onPick, picked }: { readonly onPick: M; readonly picked: boolean }) {
	return h.button
		.class("min-h-9 text-left whitespace-nowrap underline underline-offset-4")
		.attrs({ "aria-current": picked ? "true" : undefined, type: "button" })
		.on("click", onPick)
		.children(timestamp(h, at));
}

function copyDetail<M>(h: Html.H<M>, copy: AdminJob) {
	return h.section
		.key(copy.id)
		.class("scroll-mt-[calc(1rem+var(--safe-top,0px))] space-y-4 pt-2")
		.attr("aria-label", "Copy detail")
		.children(h.h2.class("text-lg font-semibold").children("Copy detail"), jobRecord(h, copy, false));
}

export function jobList(jobs: JobsClient, kind: keyof typeof WORDS) {
	const { empty, explained, title } = WORDS[kind];
	return queryView({
		events: ListEvents,
		failures: QUEUE_FAILURES,
		name: `AdminJobs-${kind}`,
		queries: ({ cursors, queue: { name: queue } }: Listed) => {
			const cursor = cursors.at(-1);
			return { page: jobs[kind].query({ limit: 10, queue, ...(cursor === undefined ? {} : { cursor }) }) };
		},
		view: (h, { page }, { props: { cursors, picked, queue }, ...reading }) => {
			const rows: readonly AdminJob[] = page.jobs;
			const copy = kind === "deadLettered" ? rows.find(({ id }) => id === picked) : undefined;
			return h.div.class("min-w-0 space-y-4").children(
				partHeading(h, title, reading),
				Table(
					h,
					rows,
					{ empty: EmptyState(h, empty, { description: explained }), key: `${queue.name} ${kind}`, label: "Jobs and failures", sorts: false },
					(column) => [
						column(
							"Failed",
							(job) => Option.getOrElse(job.completedOn, () => job.createdOn),
							(at, { id }) => openButton(h, at, { onPick: ListEvents.Picked({ id }), picked: id === picked }),
						),
						column("Reason", (job) => reasonOf(failureOf(job))),
						...(queue.subject ?? []).map(({ field, label }) => column(label, ({ data }) => subjectValue(Option.getOrUndefined(data), field))),
						column.id("Job", (id) => h.span.class("text-muted-foreground font-mono text-xs").children(id)),
					],
				),
				pager(h, {
					label: "Job pages",
					next: Option.getOrUndefined(Option.map(page.next, (cursor) => ListEvents.WentOn({ cursor }))),
					page: cursors.length + 1,
					previous: cursors.length === 0 ? undefined : ListEvents.WentBack(),
					refreshing: reading.refreshing,
				}),
				copy !== undefined && copyDetail(h, copy),
			);
		},
	});
}

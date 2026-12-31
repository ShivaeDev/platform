import { type DateTime, identity, Option } from "effect";
import type { Html } from "effect/ui/html";
import { part } from "@shivaedev/client/ui/part.ts";
import { EmptyState } from "@shivaedev/kit/EmptyState.ts";
import { Timestamp } from "@shivaedev/kit/Timestamp.ts";
import { Table } from "@shivaedev/table/Table.ts";
import type { AdminJob } from "#client/AdminJob.ts";
import { failureOf, reasonOf } from "#client/jobFailure.ts";
import { subjectValue } from "#client/subjectValue.ts";
import { Detail } from "#client/ui/jobs/Detail.ts";
import { partHeading } from "#client/ui/jobs/partHeading.ts";
import { QUEUE_REJECTIONS } from "#client/ui/jobs/queueFailures.ts";
import { jobRecord } from "#client/ui/jobs/record.ts";
import { pager } from "#client/ui/pager.ts";
import { RegisteredQueue } from "#jobs/entry.ts";
import { JobsPage } from "#jobs/Page.ts";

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
		.children(Timestamp(h, at));
}

function copyDetail<M>(h: Html.H<M>, copy: AdminJob) {
	return h.section
		.key(copy.id)
		.class("scroll-mt-[calc(1rem+var(--safe-top,0px))] space-y-4 pt-2")
		.attr("aria-label", "Copy detail")
		.children(h.h2.class("text-lg font-semibold").children("Copy detail"), jobRecord(h, copy, false));
}

// One page of the jobs of a queue, with the one that somebody opened below it.
function jobList(kind: keyof typeof WORDS) {
	const { empty, explained, title } = WORDS[kind];
	return part(`AdminJobs-${kind}`, {
		contract: JobsPage.contract,
		props: { queue: RegisteredQueue },
		queries: ({ api, cursors, queue: { name: queue } }) => {
			const cursor = cursors.at(-1);
			return { page: api[kind].query({ limit: 10, queue, ...(cursor === undefined ? {} : { cursor }) }) };
		},
		rejections: QUEUE_REJECTIONS,
		state: { cursors: identity<readonly string[]>([]), picked: identity<string | null>(null) },
		view: (h, { cursors, page, picked, queue, refresh, refreshing, set }) => {
			const rows: readonly AdminJob[] = page.jobs;
			const copy = kind === "deadLettered" ? rows.find(({ id }) => id === picked) : undefined;
			function opened(at: AdminJob["createdOn"], { id }: AdminJob) {
				return openButton(h, at, { onPick: set({ picked: id }), picked: id === picked });
			}
			const list = h.section
				.class("min-w-0 space-y-4")
				.attr("aria-label", "Job list")
				.children(
					partHeading(h, title, { refresh, refreshing }),
					Table(
						h,
						rows,
						{ empty: EmptyState(h, empty, { description: explained }), key: `${queue.name} ${kind}`, label: "Jobs and failures", sorts: false },
						(column) => [
							column("Failed", (job) => Option.getOrElse(job.completedOn, () => job.createdOn), opened),
							column("Reason", (job) => reasonOf(failureOf(job))),
							...(queue.subject ?? []).map(({ field, label }) => column(label, ({ data }) => subjectValue(Option.getOrUndefined(data), field))),
							column.id("Job", (id) => h.span.class("text-muted-foreground font-mono text-xs").children(id)),
						],
					),
					pager(h, {
						label: "Job pages",
						next: Option.getOrUndefined(Option.map(page.next, (cursor) => set({ cursors: [...cursors, cursor], picked: null }))),
						page: cursors.length + 1,
						previous: cursors.length === 0 ? undefined : set({ cursors: cursors.slice(0, -1), picked: null }),
						refreshing,
					}),
					copy !== undefined && copyDetail(h, copy),
				);
			return h.div
				.class("min-w-0 space-y-4")
				.children(list, kind === "failed" && picked !== null && Detail(h, { id: picked, key: picked, queue: queue.name }));
		},
	});
}

export const Copies = jobList("deadLettered");
export const Failed = jobList("failed");

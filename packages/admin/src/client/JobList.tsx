import { Option } from "effect";
import { useState } from "react";
import type { QueueDisplay } from "@shivaedev/jobs/display.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { JobDetail, JobRecord } from "#client/JobDetail.tsx";
import { JobPagination } from "#client/JobPagination.tsx";
import { JobsQueryPanel } from "#client/JobsQueryPanel.tsx";
import { type JobListKind, JobTable } from "#client/JobTable.tsx";
import type { AdminJob, JobsViewClient, RetryJob } from "#client/jobsTypes.ts";

export interface QueueJobs {
	readonly api: JobsViewClient;
	readonly queue: string;
	readonly retry: RetryJob | undefined;
	readonly subject?: QueueDisplay["subject"];
}

export function JobList({ api, queue, kind, retry, subject }: QueueJobs & { readonly kind: JobListKind }) {
	const [cursors, setCursors] = useState<readonly string[]>([]);
	const [selectedId, select] = useState<string>();
	const cursor = cursors.at(-1);
	const state = useQuery(api[kind].query({ ...(cursor === undefined ? {} : { cursor }), limit: 10, queue }));
	const selected = Option.flatMap(state.data, (page) => Option.fromUndefinedOr(page.jobs.find((job) => job.id === selectedId)));
	function changePage(next: readonly string[]) {
		setCursors(next);
		select(undefined);
	}
	return (
		<div className="space-y-6">
			<JobsQueryPanel state={state}>
				{(page) => (
					<>
						<JobTable jobs={page.jobs} kind={kind} select={(job) => select(job.id)} subject={subject} />
						<JobPagination change={changePage} cursors={cursors} next={page.next} pending={state.pending} />
					</>
				)}
			</JobsQueryPanel>
			<SelectedJob api={api} id={selectedId} job={selected} kind={kind} queue={queue} retry={retry} />
		</div>
	);
}

function SelectedJob({
	api,
	id,
	job,
	kind,
	queue,
	retry,
}: Omit<QueueJobs, "subject"> & {
	readonly id: string | undefined;
	readonly job: Option.Option<AdminJob>;
	readonly kind: JobListKind;
}) {
	if (kind === "failed" && id !== undefined) {
		return <JobDetail api={api} id={id} key={id} queue={queue} retry={retry} />;
	}
	if (Option.isNone(job)) {
		return null;
	}
	return (
		<section aria-label="Dead-letter detail">
			<h2 className="mb-4 text-xl font-semibold">Dead-letter detail</h2>
			<JobRecord job={job.value} />
		</section>
	);
}

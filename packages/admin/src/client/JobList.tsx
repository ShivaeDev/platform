import { Option } from "effect";
import { useState } from "react";
import type { QueueDisplay } from "@shivaedev/jobs/display.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import type { AdminJob } from "#client/AdminJob.ts";
import { JobDetail, JobRecord } from "#client/JobDetail.tsx";
import { JobPagination } from "#client/JobPagination.tsx";
import { JobsQueryPanel } from "#client/JobsQueryPanel.tsx";
import { type JobListKind, JobTable } from "#client/JobTable.tsx";
import { JobsPage } from "#jobs/Page.ts";

export interface QueueJobs {
	readonly queue: string;
	readonly subject?: QueueDisplay["subject"];
}

export function JobList({ queue, kind, subject }: QueueJobs & { readonly kind: JobListKind }) {
	const [cursors, setCursors] = useState<readonly string[]>([]);
	const [selectedId, select] = useState<string>();
	const cursor = cursors.at(-1);
	const state = useQuery(useClient(JobsPage.contract)[kind].query({ ...(cursor === undefined ? {} : { cursor }), limit: 10, queue }));
	const selected = Option.flatMap(state.data, (page) => Option.fromUndefinedOr(page.jobs.find((job) => job.id === selectedId)));
	function changePage(next: readonly string[]) {
		setCursors(next);
		select(undefined);
	}
	return (
		<div className="space-y-6">
			<JobsQueryPanel state={state} title={kind === "failed" ? "Failed" : "Kept copies"}>
				{(page) => (
					<>
						<JobTable jobs={page.jobs} kind={kind} select={(job) => select(job.id)} subject={subject} />
						<JobPagination change={changePage} cursors={cursors} next={page.next} pending={state.pending} />
					</>
				)}
			</JobsQueryPanel>
			<SelectedJob id={selectedId} job={selected} kind={kind} queue={queue} />
		</div>
	);
}

function SelectedJob({
	id,
	job,
	kind,
	queue,
}: Omit<QueueJobs, "subject"> & {
	readonly id: string | undefined;
	readonly job: Option.Option<AdminJob>;
	readonly kind: JobListKind;
}) {
	if (kind === "failed" && id !== undefined) {
		return <JobDetail id={id} key={id} queue={queue} />;
	}
	if (Option.isNone(job)) {
		return null;
	}
	return (
		<section aria-label="Copy detail">
			<h2 className="mb-4 text-lg font-semibold">Copy detail</h2>
			<JobRecord job={job.value} key={job.value.id} />
		</section>
	);
}

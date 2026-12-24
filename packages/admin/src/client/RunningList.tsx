import { useState } from "react";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { AdminCell, AdminRow, AdminTable } from "#client/AdminTable.tsx";
import { EmptyState } from "#client/EmptyState.tsx";
import { JobPagination } from "#client/JobPagination.tsx";
import { JobsQueryPanel } from "#client/JobsQueryPanel.tsx";
import { Timestamp } from "#client/Timestamp.tsx";
import { timeLeftText } from "#client/timeLeftText.ts";
import { JobsPage } from "#jobs/Page.ts";
import type { JobsRunning } from "#jobs/Running.ts";

export function RunningList({ queue }: { readonly queue: string }) {
	const [cursors, setCursors] = useState<readonly string[]>([]);
	const cursor = cursors.at(-1);
	const state = useQuery(useClient(JobsPage.contract).running.query({ ...(cursor === undefined ? {} : { cursor }), limit: 10, queue }));
	return (
		<JobsQueryPanel state={state} title="Running">
			{(page) => (
				<>
					<RunningTable jobs={page.jobs} />
					<JobPagination change={setCursors} cursors={cursors} next={page.next} pending={state.pending} />
				</>
			)}
		</JobsQueryPanel>
	);
}

function RunningTable({ jobs }: { readonly jobs: readonly JobsRunning[] }) {
	if (jobs.length === 0) {
		return <EmptyState title="No running jobs.">A job shows up here while it runs.</EmptyState>;
	}
	return (
		<AdminTable caption="Running jobs and their deadlines" headings={["Queue", "Job", "Attempt", "Started", "Deadline", "Time left"]}>
			{jobs.map((job) => (
				<RunningRow job={job} key={job.id} />
			))}
		</AdminTable>
	);
}

function RunningRow({ job }: { readonly job: JobsRunning }) {
	return (
		<AdminRow>
			<AdminCell label="Queue">{job.queue}</AdminCell>
			<AdminCell label="Job">
				<span className="font-mono text-xs">{job.id}</span>
			</AdminCell>
			<AdminCell label="Attempt">{job.attempt}</AdminCell>
			<AdminCell label="Started">
				<Timestamp time={job.startedOn} />
			</AdminCell>
			<AdminCell label="Deadline">
				<Timestamp time={job.deadline} />
			</AdminCell>
			<AdminCell label="Time left">{timeLeftText(job.timeLeft)}</AdminCell>
		</AdminRow>
	);
}

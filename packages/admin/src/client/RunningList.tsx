import { useState } from "react";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { JobPagination } from "#client/JobPagination.tsx";
import { JobsQueryPanel } from "#client/JobsQueryPanel.tsx";
import { JobCell } from "#client/JobTable.tsx";
import { Timestamp } from "#client/Timestamp.tsx";
import { timeLeftText } from "#client/timeLeftText.ts";
import { JobsPage } from "#jobs/Page.ts";
import type { JobsRunning } from "#jobs/Running.ts";

export function RunningList({ queue }: { readonly queue: string }) {
	const [cursors, setCursors] = useState<readonly string[]>([]);
	const cursor = cursors.at(-1);
	const state = useQuery(useClient(JobsPage.contract).running.query({ ...(cursor === undefined ? {} : { cursor }), limit: 10, queue }));
	return (
		<JobsQueryPanel state={state}>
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
		return <p>No running jobs.</p>;
	}
	return (
		<table className="block w-full text-left text-sm sm:table">
			<caption className="sr-only">Running jobs and their deadlines</caption>
			<thead className="hidden sm:table-header-group">
				<tr>
					{["Queue", "Job", "Attempt", "Started", "Deadline", "Time left"].map((label) => (
						<th className="p-3" key={label} scope="col">
							{label}
						</th>
					))}
				</tr>
			</thead>
			<tbody className="grid gap-4 sm:table-row-group">
				{jobs.map((job) => (
					<RunningRow job={job} key={job.id} />
				))}
			</tbody>
		</table>
	);
}

function RunningRow({ job }: { readonly job: JobsRunning }) {
	return (
		<tr className="block min-w-0 rounded-md border sm:table-row">
			<JobCell label="Queue">{job.queue}</JobCell>
			<JobCell label="Job">{job.id}</JobCell>
			<JobCell label="Attempt">{job.attempt}</JobCell>
			<JobCell label="Started">
				<Timestamp time={job.startedOn} />
			</JobCell>
			<JobCell label="Deadline">
				<Timestamp time={job.deadline} />
			</JobCell>
			<JobCell label="Time left">{timeLeftText(job.timeLeft)}</JobCell>
		</tr>
	);
}

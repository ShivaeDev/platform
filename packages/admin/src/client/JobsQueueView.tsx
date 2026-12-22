import { useState } from "react";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { JobList, type QueueJobs } from "#client/JobList.tsx";
import { JobsMetrics } from "#client/JobsMetrics.tsx";
import { JobsQueryPanel } from "#client/JobsQueryPanel.tsx";
import type { JobListKind } from "#client/JobTable.tsx";
import { RunningList } from "#client/RunningList.tsx";

function JobsOfKind({ kind, ...jobs }: QueueJobs & { readonly kind: JobListKind | "running" }) {
	if (kind === "running") {
		return <RunningList api={jobs.api} queue={jobs.queue} />;
	}
	return <JobList {...jobs} key={kind} kind={kind} />;
}

export function JobsQueueView({ label, ...jobs }: QueueJobs & { readonly label?: string | undefined }) {
	const { api, queue } = jobs;
	const [kind, setKind] = useState<JobListKind | "running">("failed");
	const counts = useQuery(api.counts.query({ queue }));
	return (
		<>
			<section aria-label="Queue counts" className="space-y-4">
				<h2 className="text-xl font-semibold">{label ?? queue}</h2>
				<JobsQueryPanel state={counts}>
					{(value) => (
						<JobsMetrics values={{ Active: value.activeCount, Failed: value.failedCount, Queued: value.queuedCount, Total: value.totalCount }} />
					)}
				</JobsQueryPanel>
			</section>
			<div aria-label="Job lists" className="flex flex-wrap gap-3" role="tablist">
				{(
					[
						["failed", "Failed"],
						["deadLettered", "Dead-lettered"],
						["running", "Running"],
					] as const
				).map(([value, tabLabel]) => (
					<button
						aria-controls={`jobs-${value}-panel`}
						aria-selected={kind === value}
						className="rounded-md border px-3 py-2"
						id={`jobs-${value}-tab`}
						key={value}
						onClick={() => setKind(value)}
						role="tab"
						type="button"
					>
						{tabLabel}
					</button>
				))}
			</div>
			<div aria-labelledby={`jobs-${kind}-tab`} id={`jobs-${kind}-panel`} role="tabpanel">
				<JobsOfKind {...jobs} kind={kind} />
			</div>
		</>
	);
}

import { useState } from "react";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { Figure, Figures } from "#client/Figures.tsx";
import { JobList, type QueueJobs } from "#client/JobList.tsx";
import { JobsQueryPanel } from "#client/JobsQueryPanel.tsx";
import type { JobListKind } from "#client/JobTable.tsx";
import { queueTitle } from "#client/queueTitle.ts";
import { RunningList } from "#client/RunningList.tsx";
import { JobsPage } from "#jobs/Page.ts";
import type { QueueHealth } from "#jobs/schemas.ts";

function JobsOfKind({ kind, ...jobs }: QueueJobs & { readonly kind: JobListKind | "running" }) {
	if (kind === "running") {
		return <RunningList queue={jobs.queue} />;
	}
	return <JobList {...jobs} key={kind} kind={kind} />;
}

type Failures = Pick<typeof QueueHealth.Type, "deadLetteredCount" | "failedCount">;

export function JobsQueueView({ failures, ...jobs }: QueueJobs & { readonly failures: Failures }) {
	const { queue } = jobs;
	const onlyCopies = failures.failedCount === 0 && failures.deadLetteredCount > 0;
	const [kind, setKind] = useState<JobListKind | "running">(onlyCopies ? "deadLettered" : "failed");
	const counts = useQuery(useClient(JobsPage.contract).counts.query({ queue }));
	return (
		<>
			<section aria-label="Queue counts">
				<JobsQueryPanel state={counts} title={queueTitle(queue)}>
					{(value) => (
						<Figures>
							<Figure label="Active" value={value.activeCount} />
							<Figure label="Failed" value={value.failedCount + failures.deadLetteredCount} />
							<Figure label="Queued" value={value.queuedCount} />
							<Figure label="Total" value={value.totalCount} />
						</Figures>
					)}
				</JobsQueryPanel>
			</section>
			<div aria-label="Job lists" className="flex gap-5 overflow-x-auto border-b" role="tablist">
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
						className="text-muted-foreground hover:text-foreground aria-selected:border-primary aria-selected:text-foreground -mb-px min-h-11 border-b-2 border-transparent text-sm font-medium whitespace-nowrap"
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

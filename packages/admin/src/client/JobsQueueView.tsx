import { useState } from "react";
import { Figure, Figures } from "#client/Figures.tsx";
import { failedJobs } from "#client/failedJobs.ts";
import { JobList, type QueueJobs } from "#client/JobList.tsx";
import type { JobListKind } from "#client/JobTable.tsx";
import { queueTitle } from "#client/queueTitle.ts";
import { RunningList } from "#client/RunningList.tsx";
import type { QueueHealth } from "#jobs/schemas.ts";

function JobsOfKind({ kind, ...jobs }: QueueJobs & { readonly kind: JobListKind | "running" }) {
	if (kind === "running") {
		return <RunningList queue={jobs.queue} />;
	}
	return <JobList {...jobs} key={kind} kind={kind} />;
}

type Health = typeof QueueHealth.Type | undefined;

function QueueFigures({ health }: { readonly health: Health }) {
	if (health === undefined) {
		return null;
	}
	return (
		<Figures>
			<Figure label="Active" value={health.activeCount} />
			<Figure label="Failed" value={failedJobs(health)} />
			<Figure label="Queued" value={health.queuedCount} />
		</Figures>
	);
}

export function JobsQueueView({ health, ...jobs }: QueueJobs & { readonly health: Health }) {
	const { queue } = jobs;
	const onlyCopies = health?.failedCount === 0 && health.deadLetteredCount > 0;
	const [kind, setKind] = useState<JobListKind | "running">(onlyCopies ? "deadLettered" : "failed");
	return (
		<>
			<section aria-label="Queue counts" className="min-w-0 space-y-4">
				<h2 className="text-lg font-semibold wrap-anywhere">{queueTitle(queue)}</h2>
				<QueueFigures health={health} />
			</section>
			<div aria-label="Job lists" className="flex gap-5 overflow-x-auto border-b" role="tablist">
				{(
					[
						["failed", "Failed"],
						["deadLettered", "Kept copies"],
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

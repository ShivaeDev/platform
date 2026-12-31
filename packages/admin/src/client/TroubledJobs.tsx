import { Link } from "@tanstack/react-router";
import { useCan } from "@shivaedev/react/adapters/permissionBoundary.ts";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { type QueryState, useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { failedJobs } from "#client/failedJobs.ts";
import { Panel } from "#client/Panel.tsx";
import { queueTitle } from "#client/queueTitle.ts";
import { JobsPage } from "#jobs/Page.ts";
import type { JobsHealth } from "#jobs/schemas.ts";
import { ReadJobs } from "#permissions.ts";

export function TroubledJobs() {
	const allowed = useCan();
	if (!allowed(ReadJobs)) {
		return null;
	}
	return <JobsPanel />;
}

function JobsPanel() {
	const health: QueryState<typeof JobsHealth.Type, unknown> = useQuery(useClient(JobsPage.contract).health.query(undefined));
	return (
		<Panel path={JobsPage.path} title="Jobs that need attention">
			<QueryView content={({ jobs }) => <TroubledQueues queues={jobs} />} query={health} />
		</Panel>
	);
}

type Queue = (typeof JobsHealth.Type)["jobs"][number];

function troubleOf(queue: Queue) {
	return queue.stalled ? "No worker takes them" : `${failedJobs(queue)} failed`;
}

function TroubledQueues({ queues }: { readonly queues: readonly Queue[] }) {
	const troubled = queues.filter((queue) => failedJobs(queue) > 0 || queue.stalled);
	if (troubled.length === 0) {
		return <p className="text-muted-foreground text-sm">All jobs are fine.</p>;
	}
	return (
		<ul className="space-y-1 text-sm">
			{troubled.map((queue) => (
				<li key={queue.name}>
					<Link className="flex min-h-11 items-center justify-between gap-4" search={{ queue: queue.name }} to={JobsPage.path}>
						<span className="min-w-0 wrap-anywhere underline underline-offset-4">{queueTitle(queue.name)}</span>
						<span className="whitespace-nowrap tabular-nums">{troubleOf(queue)}</span>
					</Link>
				</li>
			))}
		</ul>
	);
}

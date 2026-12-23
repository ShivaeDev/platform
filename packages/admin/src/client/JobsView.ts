import { createElement } from "react";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { JobsHealthMetrics } from "#client/JobsMetrics.tsx";
import { JobsQueues } from "#client/JobsQueues.tsx";
import type { JobsViewClient } from "#client/jobsTypes.ts";
import type { RegisteredQueue } from "#jobs/entry.ts";

export interface JobsViewProps {
	readonly api: JobsViewClient;
}

export function JobsView({ api }: JobsViewProps) {
	const health = useQuery(api.health.query(undefined));
	const queues = useQuery(api.queues.query(undefined));
	return createElement(
		"div",
		{ className: "min-w-0 space-y-8" },
		createElement(JobsHealthMetrics, { state: health }),
		createElement(QueryView<readonly RegisteredQueue[], unknown>, {
			content: (registered) => createElement(JobsQueues, { api, health, queues: registered }),
			query: queues,
		}),
	);
}

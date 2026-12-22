import { createElement, useState } from "react";
import type { QueueDisplay } from "@shivaedev/jobs/display.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { JobsHealthMetrics } from "#client/JobsMetrics.tsx";
import { JobsQueuePicker, JobsQueueView } from "#client/JobsQueueView.tsx";
import type { JobsViewClient } from "#client/jobsTypes.ts";
import { RunScheduleControl } from "#client/RunScheduleControl.tsx";

export interface JobsViewProps {
	readonly api: JobsViewClient;
	readonly queues: readonly (string | QueueDisplay)[];
	readonly schedules?: readonly { readonly name: string }[];
}

export function JobsView({ api, queues, schedules }: JobsViewProps) {
	const definitions = queues.map((definition) => (typeof definition === "string" ? { name: definition } : definition));
	const [name, selectQueue] = useState(definitions[0]?.name ?? "");
	const queue = definitions.find((candidate) => candidate.name === name);
	const health = useQuery(api.health.query(undefined));
	return createElement(
		"div",
		{ className: "min-w-0 space-y-8" },
		createElement(JobsHealthMetrics, { state: health }),
		queue === undefined
			? createElement("p", null, "No queues or schedules registered.")
			: createElement(
					"div",
					{ className: "min-w-0 space-y-6" },
					createElement(JobsQueuePicker, { queues: definitions, select: selectQueue, value: name }),
					schedules?.some((schedule) => schedule.name === name) ? createElement(RunScheduleControl, { api, key: `run-${name}`, queue: name }) : null,
					createElement(JobsQueueView, {
						api,
						key: name,
						label: queue.label,
						queue: name,
						subject: queue.subject,
					}),
				),
	);
}

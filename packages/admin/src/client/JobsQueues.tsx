import { useState } from "react";
import { JobsQueueView } from "#client/JobsQueueView.tsx";
import type { JobsViewClient } from "#client/jobsTypes.ts";
import { queueTitle } from "#client/queueTitle.ts";
import { RunScheduleControl } from "#client/RunScheduleControl.tsx";
import type { RegisteredQueue } from "#jobs/entry.ts";

interface JobsQueuesProps {
	readonly api: JobsViewClient;
	readonly queues: readonly RegisteredQueue[];
}

export function JobsQueues({ api, queues }: JobsQueuesProps) {
	const [selected, select] = useState<string>();
	const queue = queues.find((candidate) => candidate.name === selected) ?? queues[0];
	if (queue === undefined) {
		return <p>No queues or schedules registered.</p>;
	}
	const { name, subject } = queue;
	return (
		<div className="min-w-0 space-y-6">
			<label className="flex min-w-0 flex-col gap-2 text-sm sm:max-w-sm">
				Queue
				<select
					className="bg-background h-10 w-full max-w-full min-w-0 rounded-md border px-3"
					onChange={(event) => select(event.target.value)}
					value={name}
				>
					{queues.map((choice) => (
						<option key={choice.name} value={choice.name}>
							{queueTitle(choice.name)}
						</option>
					))}
				</select>
			</label>
			<RunScheduleControl api={api} key={`run-${name}`} queue={queue} />
			<JobsQueueView api={api} key={name} queue={name} subject={subject} />
		</div>
	);
}

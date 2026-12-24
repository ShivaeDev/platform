import { Option } from "effect";
import { useId, useState } from "react";
import type { QueryState } from "@shivaedev/react/client/resultState.ts";
import { AdminSelect } from "#client/AdminSelect.tsx";
import { EmptyState } from "#client/EmptyState.ts";
import { failedJobs } from "#client/failedJobs.ts";
import { JobsQueueView } from "#client/JobsQueueView.tsx";
import { queueTitle } from "#client/queueTitle.ts";
import { RunScheduleControl } from "#client/RunScheduleControl.tsx";
import type { RegisteredQueue } from "#jobs/entry.ts";
import type { JobsHealth } from "#jobs/schemas.ts";

interface JobsQueuesProps {
	readonly health: QueryState<typeof JobsHealth.Type, unknown>;
	readonly queues: readonly RegisteredQueue[];
}

function failures(health: JobsQueuesProps["health"], queue: string): string {
	const failed = Option.getOrUndefined(health.data)?.jobs.find(({ name }) => name === queue);
	return failed === undefined || failedJobs(failed) === 0 ? "" : ` (${failedJobs(failed)} failed)`;
}

export function JobsQueues({ health, queues }: JobsQueuesProps) {
	const [selected, setSelected] = useState<string>();
	const queue = queues.find((candidate) => candidate.name === selected) ?? queues[0];
	if (queue === undefined) {
		return <EmptyState title="No queues or schedules registered.">A module names its queues in its server registration.</EmptyState>;
	}
	const { name, subject } = queue;
	return (
		<div className="min-w-0 space-y-6">
			<div className="flex flex-wrap items-end gap-3">
				<QueueChoice health={health} onChoose={setSelected} queue={name} queues={queues} />
				<RunScheduleControl key={`run-${name}`} queue={queue} />
			</div>
			<JobsQueueView key={name} queue={name} subject={subject} />
		</div>
	);
}

function QueueChoice({ health, onChoose, queue, queues }: JobsQueuesProps & { readonly onChoose: (name: string) => void; readonly queue: string }) {
	const choiceId = useId();
	return (
		<div className="grid min-w-0 gap-1.5">
			<label className="text-sm font-medium" htmlFor={choiceId}>
				Queue
			</label>
			<AdminSelect id={choiceId} onChange={(event) => onChoose(event.target.value)} value={queue}>
				{queues.map(({ name }) => (
					<option key={name} value={name}>
						{`${queueTitle(name)}${failures(health, name)}`}
					</option>
				))}
			</AdminSelect>
		</div>
	);
}

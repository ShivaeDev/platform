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
	readonly asked: unknown;
	readonly health: QueryState<typeof JobsHealth.Type, unknown>;
	readonly queues: readonly RegisteredQueue[];
}

const NO_FAILURES = { deadLetteredCount: 0, failedCount: 0 };
function failuresOf(health: JobsQueuesProps["health"], queue: string) {
	return Option.getOrUndefined(health.data)?.jobs.find(({ name }) => name === queue) ?? NO_FAILURES;
}

// The page stays on the queue it opened on, also when a retry leaves that one without a failure.
export function JobsQueues({ asked, health, queues }: JobsQueuesProps) {
	const [selected, setSelected] = useState(
		() => (queues.find((queue) => queue.name === asked) ?? queues.find((queue) => failedJobs(failuresOf(health, queue.name)) > 0))?.name,
	);
	const shown = queues.find((queue) => queue.name === selected) ?? queues[0];
	if (shown === undefined) {
		return <EmptyState title="No queues or schedules registered.">A module names its queues in its server registration.</EmptyState>;
	}
	const { name, subject } = shown;
	return (
		<div className="min-w-0 space-y-6">
			<div className="flex flex-wrap items-end gap-3">
				<QueueChoice health={health} onChoose={setSelected} queue={name} queues={queues} />
				<RunScheduleControl key={`run-${name}`} queue={shown} />
			</div>
			<JobsQueueView failures={failuresOf(health, name)} key={name} queue={name} subject={subject} />
		</div>
	);
}

function QueueChoice({
	health,
	onChoose,
	queue,
	queues,
}: Omit<JobsQueuesProps, "asked"> & { readonly onChoose: (name: string) => void; readonly queue: string }) {
	const choiceId = useId();
	return (
		<div className="grid min-w-0 gap-1.5">
			<label className="text-sm font-medium" htmlFor={choiceId}>
				Queue
			</label>
			<AdminSelect id={choiceId} onChange={(event) => onChoose(event.target.value)} value={queue}>
				{queues.map(({ name }) => (
					<QueueOption failed={failedJobs(failuresOf(health, name))} key={name} name={name} />
				))}
			</AdminSelect>
		</div>
	);
}

function QueueOption({ failed, name }: { readonly failed: number; readonly name: string }) {
	const failures = failed === 0 ? "" : ` (${failed} failed)`;
	return <option value={name}>{`${queueTitle(name)}${failures}`}</option>;
}

import { Option } from "effect";
import { useCan } from "@shivaedev/react/adapters/permissionBoundary.ts";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { ActionOutcome } from "#client/ActionOutcome.tsx";
import { AdminButton } from "#client/AdminButton.tsx";
import type { JobsViewClient } from "#client/jobsTypes.ts";
import type { RegisteredQueue } from "#jobs/entry.ts";
import { RetryJobs } from "#permissions.ts";

interface RunScheduleProps {
	readonly api: JobsViewClient;
	readonly queue: string;
}

export function RunScheduleControl({ api, queue }: { readonly api: JobsViewClient; readonly queue: RegisteredQueue }) {
	const allowed = useCan();
	if (!(queue.schedule && allowed(RetryJobs))) {
		return null;
	}
	return <RunScheduleButton api={api} queue={queue.name} />;
}

function RunScheduleButton({ api, queue }: RunScheduleProps) {
	const action = useAction(api.runScheduleNow, { silent: true });
	return (
		<div className="space-y-2">
			<AdminButton disabled={action.pending} onClick={() => action.dispatch({ queue })}>
				{action.pending ? "Requesting…" : "Run now"}
			</AdminButton>
			<ActionOutcome
				action={action}
				done={(job) => (Option.isSome(job) ? "Run requested." : "No run enqueued.")}
				failed="Could not run this schedule."
			/>
		</div>
	);
}

import { Option } from "effect";
import { useCan } from "@shivaedev/react/adapters/permissionBoundary.ts";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { ActionOutcome } from "#client/ActionOutcome.tsx";
import { JobButton } from "#client/JobButton.tsx";
import type { JobsViewClient } from "#client/jobsTypes.ts";
import { RetryJobs } from "#permissions.ts";

interface RunScheduleProps {
	readonly api: JobsViewClient;
	readonly queue: string;
}

export function RunScheduleControl(props: RunScheduleProps) {
	const allowed = useCan();
	if (!allowed(RetryJobs)) {
		return null;
	}
	return <RunScheduleButton {...props} />;
}

function RunScheduleButton({ api, queue }: RunScheduleProps) {
	const action = useAction(api.runScheduleNow, { silent: true });
	return (
		<div className="space-y-2">
			<JobButton disabled={action.pending} onClick={() => action.dispatch({ queue })}>
				{action.pending ? "Requesting…" : "Run now"}
			</JobButton>
			<ActionOutcome
				action={action}
				done={(job) => (Option.isSome(job) ? "Run requested." : "No run enqueued.")}
				failed="Could not run this schedule."
			/>
		</div>
	);
}

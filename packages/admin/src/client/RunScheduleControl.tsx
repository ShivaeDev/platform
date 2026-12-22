import { Option } from "effect";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { ActionOutcome } from "#client/ActionOutcome.tsx";
import { JobButton } from "#client/JobButton.tsx";
import type { RunScheduleNow } from "#client/jobsTypes.ts";

export function RunScheduleControl({ queue, run }: { readonly queue: string; readonly run: RunScheduleNow }) {
	const action = useAction(run);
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

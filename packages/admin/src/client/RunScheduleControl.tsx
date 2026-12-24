import { Option } from "effect";
import { useCan } from "@shivaedev/react/adapters/permissionBoundary.ts";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { ActionOutcome } from "#client/ActionOutcome.tsx";
import { AdminButton } from "#client/AdminButton.tsx";
import type { RegisteredQueue } from "#jobs/entry.ts";
import { JobsPage } from "#jobs/Page.ts";
import { RetryJobs } from "#permissions.ts";

export function RunScheduleControl({ queue }: { readonly queue: RegisteredQueue }) {
	const allowed = useCan();
	if (!(queue.schedule && allowed(RetryJobs))) {
		return null;
	}
	return <RunScheduleButton queue={queue.name} />;
}

function RunScheduleButton({ queue }: { readonly queue: string }) {
	const action = useAction(useClient(JobsPage.contract).runScheduleNow, { silent: true });
	return (
		<div className="flex flex-wrap items-center gap-3">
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

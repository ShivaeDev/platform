import { type DateTime, Option } from "effect";
import type { ReactNode } from "react";
import { useCan } from "@shivaedev/react/adapters/permissionBoundary.ts";
import { useAction, useQuery } from "@shivaedev/react/client/resultState.ts";
import { ActionOutcome } from "#client/ActionOutcome.tsx";
import { AdminButton } from "#client/AdminButton.tsx";
import { JobsQueryPanel } from "#client/JobsQueryPanel.tsx";
import { UnfitPayload } from "#client/JobTable.tsx";
import type { AdminJob, JobsViewClient } from "#client/jobsTypes.ts";
import { Timestamp } from "#client/Timestamp.tsx";
import { RetryJobs } from "#permissions.ts";

export function JobDetail({ api, queue, id }: { readonly api: JobsViewClient; readonly queue: string; readonly id: string }) {
	const state = useQuery(api.job.query({ id, queue }));
	return (
		<section aria-label="Job detail">
			<h2 className="mb-4 text-xl font-semibold">Job detail</h2>
			<JobsQueryPanel state={state}>{(job) => <JobResult api={api} job={job} />}</JobsQueryPanel>
		</section>
	);
}

function JobResult({ api, job }: { readonly api: JobsViewClient; readonly job: Option.Option<AdminJob> }) {
	if (Option.isNone(job)) {
		return <p>Job not found.</p>;
	}
	return (
		<JobRecord job={job.value}>
			<RetryControl api={api} job={job.value} />
		</JobRecord>
	);
}

export function JobRecord({ children, job }: { readonly children?: ReactNode; readonly job: AdminJob }) {
	function shown(time: DateTime.DateTime) {
		return <Timestamp time={time} />;
	}
	const failure = ("sourceOutput" in job ? job.sourceOutput : job.output)?.message ?? "No failure recorded.";
	return (
		<div className="min-w-0 rounded-md border p-4">
			<div className="min-w-0 space-y-4">
				<dl className="grid min-w-0 gap-3 text-sm wrap-anywhere sm:grid-cols-2">
					{Object.entries({
						Attempt: job.attempt,
						Completed: Option.match(job.completedOn, { onNone: () => "—", onSome: shown }),
						Created: shown(job.createdOn),
						"ID": job.id,
						Queue: job.queue,
						"Retry count / limit": `${job.retryCount} / ${job.retryLimit}`,
						Started: Option.match(job.startedOn, { onNone: () => "—", onSome: shown }),
						State: job.state,
					}).map(([label, value]) => (
						<div key={label}>
							<dt className="text-muted-foreground">{label}</dt>
							<dd>{value}</dd>
						</div>
					))}
				</dl>
				<h3 className="font-medium">Payload</h3>
				<pre className="bg-muted max-w-full overflow-auto rounded-md p-3 text-xs">
					{Option.match(job.data, { onNone: () => <UnfitPayload />, onSome: (data) => JSON.stringify(data, null, 2) })}
				</pre>
				<h3 className="font-medium">Failure</h3>
				<p className="wrap-anywhere">{failure}</p>
				<h3 className="font-medium">Output</h3>
				<pre className="bg-muted max-w-full overflow-auto rounded-md p-3 text-xs">{JSON.stringify(job.output, null, 2)}</pre>
				<DeadLetterSource job={job} />
				{children}
			</div>
		</div>
	);
}

function DeadLetterSource({ job }: { readonly job: AdminJob }) {
	if (!("sourceId" in job)) {
		return null;
	}
	return (
		<>
			<h3 className="font-medium">Dead-letter source</h3>
			<p className="text-sm break-all">{Option.getOrElse(job.sourceId, () => "Unknown original")}</p>
			<pre className="bg-muted max-w-full overflow-auto rounded-md p-3 text-xs">{JSON.stringify(job.sourceOutput, null, 2)}</pre>
		</>
	);
}

function RetryControl(props: { readonly api: JobsViewClient; readonly job: AdminJob }) {
	const allowed = useCan();
	if (props.job.state !== "failed" || !allowed(RetryJobs)) {
		return null;
	}
	return <RetryButton {...props} />;
}

function RetryButton({ api, job }: { readonly api: JobsViewClient; readonly job: AdminJob }) {
	const action = useAction(api.retry, { silent: true });
	return (
		<div className="space-y-2">
			<AdminButton disabled={action.pending} onClick={() => action.dispatch({ id: job.id, queue: job.queue })}>
				{action.pending ? "Retrying…" : "Retry job"}
			</AdminButton>
			<ActionOutcome action={action} done={() => "Retry requested."} failed="Could not retry this job. Refresh and try again." />
		</div>
	);
}

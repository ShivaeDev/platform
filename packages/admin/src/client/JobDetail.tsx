import { type DateTime, Option } from "effect";
import type { ReactNode } from "react";
import type { JobFailure } from "@shivaedev/jobs/JobFailure.ts";
import { useCan } from "@shivaedev/react/adapters/permissionBoundary.ts";
import { useAction, useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { ActionOutcome } from "#client/ActionOutcome.ts";
import { AdminButton } from "#client/AdminButton.ts";
import type { AdminJob } from "#client/AdminJob.ts";
import { EmptyState } from "#client/EmptyState.ts";
import { JobsQueryPanel } from "#client/JobsQueryPanel.tsx";
import { UnfitContents } from "#client/JobTable.tsx";
import { failureOf, reasonOf } from "#client/jobFailure.ts";
import { Timestamp } from "#client/Timestamp.ts";
import { JobsPage } from "#jobs/Page.ts";
import { RetryJobs } from "#permissions.ts";

export function JobDetail({ queue, id }: { readonly queue: string; readonly id: string }) {
	const state = useQuery(useClient(JobsPage.contract).job.query({ id, queue }));
	return (
		<section aria-label="Job detail" className="scroll-mt-[calc(1rem+var(--safe-top,0px))]">
			<JobsQueryPanel state={state} title="Job detail">
				{(job) => <JobResult job={job} />}
			</JobsQueryPanel>
		</section>
	);
}

function JobResult({ job }: { readonly job: Option.Option<AdminJob> }) {
	if (Option.isNone(job)) {
		return <EmptyState title="Job not found.">It ran, or it was removed after a while.</EmptyState>;
	}
	return (
		<JobRecord job={job.value}>
			<RetryControl job={job.value} />
		</JobRecord>
	);
}

export function JobRecord({ children, job }: { readonly children?: ReactNode; readonly job: AdminJob }) {
	function shown(time: DateTime.DateTime) {
		return <Timestamp time={time} />;
	}
	function orDash(time: Option.Option<DateTime.DateTime>) {
		return Option.match(time, { onNone: () => "—", onSome: shown });
	}
	const course = [
		["Started", orDash(job.startedOn)],
		["Finished", orDash(job.completedOn)],
		["State", job.state],
		["Tries", `${job.attempt} of ${job.retryLimit + 1}`],
	] as const;
	const facts = [["Created", shown(job.createdOn)], ...("sourceId" in job ? [] : course), ["Queue", job.queue], ["Job", job.id]] as const;
	return (
		<div className="bg-card min-w-0 rounded-lg border p-4" ref={bringIntoView}>
			<div className="min-w-0 space-y-4">
				<dl className="grid min-w-0 gap-3 text-sm wrap-anywhere sm:grid-cols-2">
					{facts.map(([label, value]) => (
						<div key={label}>
							<dt className="text-muted-foreground">{label}</dt>
							<dd>{value}</dd>
						</div>
					))}
				</dl>
				<h3 className="font-medium">Reason</h3>
				<JobReason failure={failureOf(job)} />
				<h3 className="font-medium">Contents</h3>
				<pre className="bg-background rounded-md border p-3 text-xs wrap-anywhere whitespace-pre-wrap">
					{Option.match(job.data, { onNone: () => <UnfitContents />, onSome: (data) => JSON.stringify(data, null, 2) })}
				</pre>
				<h3 className="font-medium">Output</h3>
				<pre className="bg-background rounded-md border p-3 text-xs wrap-anywhere whitespace-pre-wrap">{JSON.stringify(job.output, null, 2)}</pre>
				<DeadLetterSource job={job} />
				{children}
			</div>
		</div>
	);
}

// The record opens below the list, which on a phone is below the screen.
function bringIntoView(record: HTMLElement | null) {
	record?.closest("section")?.scrollIntoView({ block: "start" });
}

function JobReason({ failure }: { readonly failure: JobFailure | null }) {
	return (
		<div className="space-y-1 wrap-anywhere">
			<p>{reasonOf(failure)}</p>
			<WrappedIn failure={failure} />
		</div>
	);
}

function WrappedIn({ failure }: { readonly failure: JobFailure | null }) {
	if (failure?.rootCause === undefined) {
		return null;
	}
	return <p className="text-muted-foreground text-sm">{failure.message}</p>;
}

function DeadLetterSource({ job }: { readonly job: AdminJob }) {
	if (!("sourceId" in job)) {
		return null;
	}
	return (
		<>
			<h3 className="font-medium">Copy of</h3>
			<p className="text-sm break-all">{Option.getOrElse(job.sourceId, () => "Unknown original")}</p>
			<pre className="bg-background rounded-md border p-3 text-xs wrap-anywhere whitespace-pre-wrap">{JSON.stringify(job.sourceOutput, null, 2)}</pre>
		</>
	);
}

function RetryControl({ job }: { readonly job: AdminJob }) {
	const allowed = useCan();
	if (job.state !== "failed" || !allowed(RetryJobs)) {
		return null;
	}
	return <RetryButton job={job} />;
}

function RetryButton({ job }: { readonly job: AdminJob }) {
	const action = useAction(useClient(JobsPage.contract).retry, { silent: true });
	return (
		<div className="space-y-2">
			<AdminButton disabled={action.pending} onClick={() => action.dispatch({ id: job.id, queue: job.queue })}>
				{action.pending ? "Retrying…" : "Retry job"}
			</AdminButton>
			<ActionOutcome action={action} done={() => "Retry requested."} failed="Could not retry this job. Refresh and try again." />
		</div>
	);
}

import { Option, Predicate } from "effect";
import type { ReactNode } from "react";
import type { QueueDisplay } from "@shivaedev/jobs/display.ts";
import { AdminButton } from "#client/AdminButton.tsx";
import type { AdminJob } from "#client/jobsTypes.ts";

export type JobListKind = "failed" | "deadLettered";

interface JobTableProps {
	readonly jobs: readonly AdminJob[];
	readonly kind: JobListKind;
	readonly select: (job: AdminJob) => void;
	readonly subject?: QueueDisplay["subject"];
}

const noSubjectColumns: NonNullable<QueueDisplay["subject"]> = [];

export function JobTable({ jobs, kind, select, subject = noSubjectColumns }: JobTableProps) {
	if (jobs.length === 0) {
		return <p>No {kind === "failed" ? "failed" : "dead-lettered"} jobs.</p>;
	}
	return (
		<table className="block w-full text-left text-sm sm:table">
			<caption className="sr-only">Jobs and failures</caption>
			<thead className="hidden sm:table-header-group">
				<tr>
					{["Job", "State", "Attempt", "Failure"].map((label) => (
						<th className="p-3" key={label} scope="col">
							{label}
						</th>
					))}
					{subject.map(({ field, label }) => (
						<th className="p-3" key={field} scope="col">
							{label}
						</th>
					))}
				</tr>
			</thead>
			<tbody className="grid gap-4 sm:table-row-group">
				{jobs.map((job) => (
					<JobRow job={job} key={job.id} select={select} subject={subject} />
				))}
			</tbody>
		</table>
	);
}

function JobRow({
	job,
	select,
	subject,
}: {
	readonly job: AdminJob;
	readonly select: (job: AdminJob) => void;
	readonly subject: NonNullable<QueueDisplay["subject"]>;
}) {
	const failure = ("sourceOutput" in job ? job.sourceOutput : job.output)?.message ?? "No failure recorded.";
	return (
		<tr className="block min-w-0 rounded-md border sm:table-row">
			<JobCell label="Job">
				<AdminButton onClick={() => select(job)}>{job.id}</AdminButton>
			</JobCell>
			<JobCell label="State">{job.state}</JobCell>
			<JobCell label="Attempt">{job.attempt}</JobCell>
			<JobCell label="Failure">{failure}</JobCell>
			<SubjectCells data={job.data} subject={subject} />
		</tr>
	);
}

function SubjectCells({ data, subject }: { readonly data: Option.Option<unknown>; readonly subject: NonNullable<QueueDisplay["subject"]> }) {
	if (Option.isSome(data)) {
		return subject.map(({ field, label }) => (
			<JobCell key={field} label={label}>
				{subjectValue(data.value, field)}
			</JobCell>
		));
	}
	if (subject.length === 0) {
		return null;
	}
	return (
		<JobCell label="Payload" span={subject.length}>
			<UnfitPayload />
		</JobCell>
	);
}

function subjectValue(data: unknown, field: string): string {
	const value = Predicate.isObject(data) ? data[field] : undefined;
	if (value === undefined || value === null) {
		return "—";
	}
	return typeof value === "string" ? value : JSON.stringify(value);
}

export function UnfitPayload() {
	return "The payload no longer fits its queue.";
}

export function JobCell({ label, children, span }: { readonly label: string; readonly children: ReactNode; readonly span?: number }) {
	return (
		<td className="block min-w-0 p-3 wrap-anywhere sm:table-cell" colSpan={span}>
			<span className="block font-medium sm:hidden">{label}</span>
			<div>{children}</div>
		</td>
	);
}

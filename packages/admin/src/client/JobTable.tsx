import { Option, Predicate } from "effect";
import type { QueueDisplay } from "@shivaedev/jobs/display.ts";
import type { AdminJob } from "#client/AdminJob.ts";
import { AdminCell, AdminRow, AdminTable } from "#client/AdminTable.tsx";
import { EmptyState } from "#client/EmptyState.tsx";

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
		return (
			<EmptyState title={kind === "failed" ? "No failed jobs." : "No dead-lettered jobs."}>
				{kind === "failed" ? "A job that fails waits here for another try." : "A job that used up its tries ends here."}
			</EmptyState>
		);
	}
	return (
		<AdminTable caption="Jobs and failures" headings={["Job", "State", "Attempt", "Failure", ...subject.map(({ label }) => label)]}>
			{jobs.map((job) => (
				<JobRow job={job} key={job.id} select={select} subject={subject} />
			))}
		</AdminTable>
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
		<AdminRow>
			<AdminCell label="Job">
				<button className="text-left font-mono text-xs wrap-anywhere underline underline-offset-4" onClick={() => select(job)} type="button">
					{job.id}
				</button>
			</AdminCell>
			<AdminCell label="State">{job.state}</AdminCell>
			<AdminCell label="Attempt">{job.attempt}</AdminCell>
			<AdminCell label="Failure">{failure}</AdminCell>
			<SubjectCells data={job.data} subject={subject} />
		</AdminRow>
	);
}

function SubjectCells({ data, subject }: { readonly data: Option.Option<unknown>; readonly subject: NonNullable<QueueDisplay["subject"]> }) {
	if (Option.isSome(data)) {
		return subject.map(({ field, label }) => (
			<AdminCell key={field} label={label}>
				{subjectValue(data.value, field)}
			</AdminCell>
		));
	}
	if (subject.length === 0) {
		return null;
	}
	return (
		<AdminCell label="Payload" span={subject.length}>
			<UnfitPayload />
		</AdminCell>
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

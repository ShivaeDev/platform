import { Option, Predicate } from "effect";
import type { QueueDisplay } from "@shivaedev/jobs/display.ts";
import type { AdminJob } from "#client/AdminJob.ts";
import { AdminCell, AdminRow, AdminTable } from "#client/AdminTable.tsx";
import { EmptyState } from "#client/EmptyState.ts";
import { failureOf, reasonOf } from "#client/jobFailure.ts";
import { Timestamp } from "#client/Timestamp.ts";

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
			<EmptyState title={kind === "failed" ? "No failed jobs." : "No kept copies."}>
				{kind === "failed"
					? "A job that fails waits here for another try."
					: "When a job has used up its tries, a copy of it stays here until the job succeeds."}
			</EmptyState>
		);
	}
	return (
		<AdminTable caption="Jobs and failures" headings={["Failed", "Reason", ...subject.map(({ label }) => label), "Job"]}>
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
	return (
		<AdminRow>
			<AdminCell label="Failed">
				<button className="min-h-9 text-left whitespace-nowrap underline underline-offset-4" onClick={() => select(job)} type="button">
					<Timestamp time={Option.getOrElse(job.completedOn, () => job.createdOn)} />
				</button>
			</AdminCell>
			<AdminCell label="Reason">{reasonOf(failureOf(job))}</AdminCell>
			<SubjectCells data={job.data} subject={subject} />
			<AdminCell label="Job">
				<span className="text-muted-foreground font-mono text-xs">{job.id}</span>
			</AdminCell>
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
		<AdminCell label="Contents" span={subject.length}>
			<UnfitContents />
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

export function UnfitContents() {
	return "Its contents no longer fit its queue.";
}

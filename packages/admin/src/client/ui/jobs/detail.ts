import { Option } from "effect";
import type { Html } from "effect/ui/html";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { EmptyState } from "@shivaedev/kit/EmptyState.ts";
import type { AdminJob } from "#client/AdminJob.ts";
import { outcomeButton } from "#client/ui/jobs/outcomeButton.ts";
import { partHeading } from "#client/ui/jobs/partHeading.ts";
import { type JobsClient, QUEUE_FAILURES } from "#client/ui/jobs/queueFailures.ts";
import { jobRecord } from "#client/ui/jobs/record.ts";
import { Permitted } from "#client/ui/Permitted.ts";
import { RetryJobs } from "#permissions.ts";

export function jobDetail(jobs: JobsClient) {
	const retryButton = outcomeButton({
		command: jobs.retry,
		done: () => "Retry requested.",
		refused: "Could not retry this job. Refresh and try again.",
		sending: "Retrying…",
		words: "Retry job",
	});
	function retry<M>(h: Html.H<M>, { id, queue }: AdminJob) {
		return Permitted(h, { props: { permission: RetryJobs }, slots: { otherwise: h.span, part: retryButton(h, { id, queue }) } });
	}
	return queryView({
		failures: QUEUE_FAILURES,
		name: "AdminJobDetail",
		queries: ({ id, queue }: { readonly id: string; readonly queue: string }) => ({ found: jobs.job.query({ id, queue }) }),
		view: (h, { found, ...reading }) =>
			h.section
				.class("min-w-0 scroll-mt-[calc(1rem+var(--safe-top,0px))] space-y-4")
				.attr("aria-label", "Job detail")
				.children(
					partHeading(h, "Job detail", reading),
					Option.match(found, {
						onNone: () => EmptyState(h, { description: "It ran, or it was removed after a while.", title: "Job not found." }),
						onSome: (job) => jobRecord(h, job, job.state === "failed" && retry(h, job)),
					}),
				),
	});
}

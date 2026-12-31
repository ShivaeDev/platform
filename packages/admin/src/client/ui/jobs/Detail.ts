import { Option, Schema } from "effect";
import type { Html } from "effect/ui/html";
import { Permitted } from "@shivaedev/client/ui/Permitted.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { EmptyState } from "@shivaedev/kit/EmptyState.ts";
import type { AdminJob } from "#client/AdminJob.ts";
import { partHeading } from "#client/ui/jobs/partHeading.ts";
import { type JobsClient, QUEUE_REJECTIONS, RETRY_REJECTIONS } from "#client/ui/jobs/queueFailures.ts";
import { jobRecord } from "#client/ui/jobs/record.ts";
import { JobsPage } from "#jobs/Page.ts";
import { RetryJobs } from "#permissions.ts";

function retry<M>(h: Html.H<M>, jobs: JobsClient, { id, queue }: AdminJob) {
	const again = Button(h, "Retry job", {
		runs: send(jobs.retry, { id, queue }, { rejections: RETRY_REJECTIONS, says: "Retry requested." }),
		variant: "outline",
	});
	return Permitted(h, { part: again, permission: RetryJobs });
}

export const Detail = part("AdminJobDetail", {
	contract: JobsPage.contract,
	props: { id: Schema.String, queue: Schema.String },
	queries: ({ api, id, queue }) => ({ found: api.job.query({ id, queue }) }),
	rejections: QUEUE_REJECTIONS,
	view: (h, { api, found, ...reading }) =>
		h.section
			.class("min-w-0 scroll-mt-[calc(1rem+var(--safe-top,0px))] space-y-4")
			.attr("aria-label", "Job detail")
			.children(
				partHeading(h, "Job detail", reading),
				Option.match(found, {
					onNone: () => EmptyState(h, "Job not found.", { description: "It ran, or it was removed after a while." }),
					onSome: (job) => jobRecord(h, job, job.state === "failed" && retry(h, api, job)),
				}),
			),
});

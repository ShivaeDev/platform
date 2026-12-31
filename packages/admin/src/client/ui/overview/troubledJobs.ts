import type { Html } from "effect/ui/html";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { failedJobs } from "#client/failedJobs.ts";
import { queueTitle } from "#client/queueTitle.ts";
import { HEALTH_FAILURES, type JobsClient } from "#client/ui/jobs/queueFailures.ts";
import { quiet } from "#client/ui/quiet.ts";
import { JobsPage } from "#jobs/Page.ts";
import type { QueueHealth } from "#jobs/schemas.ts";

function queueLink<M>(h: Html.H<M>, queue: typeof QueueHealth.Type) {
	return h.a
		.class("flex min-h-11 items-center justify-between gap-4")
		.attr("href", `${JobsPage.path}?queue=${encodeURIComponent(queue.name)}`)
		.children(
			h.span.class("min-w-0 wrap-anywhere underline underline-offset-4").children(queueTitle(queue.name)),
			h.span.class("whitespace-nowrap tabular-nums").children(queue.stalled ? "No worker takes them" : `${failedJobs(queue)} failed`),
		);
}

export function troubledJobs(jobs: JobsClient) {
	return queryView({
		failures: HEALTH_FAILURES,
		name: "AdminTroubledJobs",
		queries: () => ({ health: jobs.health.query() }),
		view: (h, { health }) => {
			const troubled = health.jobs.filter((queue) => failedJobs(queue) > 0 || queue.stalled);
			return troubled.length === 0
				? quiet(h, "All jobs are fine.")
				: h.ul.class("space-y-1 text-sm").children(...troubled.map((queue) => h.li.key(queue.name).children(queueLink(h, queue))));
		},
	});
}

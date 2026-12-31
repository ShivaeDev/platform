import type { Html } from "effect/ui/html";
import { part } from "@shivaedev/client/ui/part.ts";
import { failedJobs } from "#client/failedJobs.ts";
import { nameTitle } from "#client/nameTitle.ts";
import { HEALTH_REJECTIONS } from "#client/ui/jobs/queueFailures.ts";
import { quiet } from "#client/ui/quiet.ts";
import { JobsPage } from "#jobs/Page.ts";
import type { QueueHealth } from "#jobs/schemas.ts";

function queueLink<M>(h: Html.H<M>, queue: typeof QueueHealth.Type) {
	return h.a
		.class("flex min-h-11 items-center justify-between gap-4")
		.attr("href", `${JobsPage.path}?queue=${encodeURIComponent(queue.name)}`)
		.children(
			h.span.class("min-w-0 wrap-anywhere underline underline-offset-4").children(nameTitle(queue.name)),
			h.span.class("whitespace-nowrap tabular-nums").children(queue.stalled ? "No worker takes them" : `${failedJobs(queue)} failed`),
		);
}

export const TroubledJobs = part("AdminTroubledJobs", {
	contract: JobsPage.contract,
	queries: ({ api }) => ({ health: api.health.query() }),
	rejections: HEALTH_REJECTIONS,
	view: (h, { health }) => {
		const queues = health.jobs.filter((queue) => failedJobs(queue) > 0 || queue.stalled);
		return queues.length === 0
			? quiet(h, "All jobs are fine.")
			: h.ul.class("space-y-1 text-sm").children(...queues.map((queue) => h.li.key(queue.name).children(queueLink(h, queue))));
	},
});

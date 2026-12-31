import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { figures } from "#client/ui/figures.ts";
import { partHeading } from "#client/ui/jobs/partHeading.ts";
import { queueBrowser } from "#client/ui/jobs/queueBrowser.ts";
import { HEALTH_FAILURES, type JobsClient } from "#client/ui/jobs/queueFailures.ts";

export function jobsScreen(jobs: JobsClient) {
	const Queues = queueBrowser(jobs);
	return queryView({
		failures: HEALTH_FAILURES,
		name: "AdminJobs",
		queries: (_: { readonly asked: string | undefined }) => ({ health: jobs.health.query(), queues: jobs.queues.query() }),
		view: (h, { health, queues }, { props: { asked }, ...reading }) =>
			h.div.class("min-w-0 space-y-8").children(
				h.section
					.class("min-w-0 space-y-4")
					.attr("aria-label", "Jobs health")
					.children(
						partHeading(h, "Health", reading),
						figures(h, [
							["Active", health.activeTotal],
							["Failed", health.failedTotal + health.deadLetteredTotal],
							["Queued", health.queuedTotal],
							["Ready", health.readyTotal],
						]),
					),
				Queues(h, { props: { asked, health: health.jobs, queues } }),
			),
	});
}

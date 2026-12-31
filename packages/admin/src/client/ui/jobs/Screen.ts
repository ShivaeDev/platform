import * as Atom from "effect/reactivity/Atom";
import { contractView } from "@shivaedev/client/ui/contractView.ts";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { Figures } from "@shivaedev/kit/Figures.ts";
import { partHeading } from "#client/ui/jobs/partHeading.ts";
import { queueBrowser } from "#client/ui/jobs/queueBrowser.ts";
import { HEALTH_FAILURES, type JobsClient } from "#client/ui/jobs/queueFailures.ts";
import { JobsPage } from "#jobs/Page.ts";

function jobsScreen(jobs: JobsClient) {
	const Queues = queueBrowser(jobs);
	return queryView({
		failures: HEALTH_FAILURES,
		name: "AdminJobs",
		queries: (_: { readonly asked: string | undefined }) => ({ health: jobs.health.query(), queues: jobs.queues.query() }),
		view: (h, { asked, health, queues, ...reading }) =>
			h.div.class("min-w-0 space-y-8").children(
				h.section
					.class("min-w-0 space-y-4")
					.attr("aria-label", "Jobs health")
					.children(
						partHeading(h, "Health", reading),
						Figures(h, [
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

const screenOf = Atom.family(jobsScreen);
export const JobsScreen = contractView("AdminJobsScreen", JobsPage.contract, (h, api, given: { readonly asked: string | undefined }) =>
	screenOf(api)(h, { props: given }),
);

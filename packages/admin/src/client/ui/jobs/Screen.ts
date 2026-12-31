import { Schema } from "effect";
import { part } from "@shivaedev/client/ui/part.ts";
import { Figures } from "@shivaedev/kit/Figures.ts";
import { partHeading } from "#client/ui/jobs/partHeading.ts";
import { QueueBrowser } from "#client/ui/jobs/QueueBrowser.ts";
import { HEALTH_REJECTIONS } from "#client/ui/jobs/queueFailures.ts";
import { JobsPage } from "#jobs/Page.ts";

export const JobsScreen = part("AdminJobs", {
	contract: JobsPage.contract,
	props: { asked: Schema.UndefinedOr(Schema.String) },
	queries: ({ api }) => ({ health: api.health.query(), queues: api.queues.query() }),
	rejections: HEALTH_REJECTIONS,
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
			QueueBrowser(h, { asked, health: health.jobs, queues }),
		),
});

import { identity, Option, Schema } from "effect";
import type { Html } from "effect/ui/html";
import { Permitted } from "@shivaedev/client/ui/Permitted.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { EmptyState } from "@shivaedev/kit/EmptyState.ts";
import { Figures } from "@shivaedev/kit/Figures.ts";
import { Select } from "@shivaedev/kit/Select.ts";
import { failedJobs } from "#client/failedJobs.ts";
import { nameTitle } from "#client/nameTitle.ts";
import { QueueLists } from "#client/ui/jobs/QueueLists.ts";
import { type JobsClient, RUN_REJECTIONS } from "#client/ui/jobs/queueFailures.ts";
import { RegisteredQueue } from "#jobs/entry.ts";
import { JobsPage } from "#jobs/Page.ts";
import { QueueHealth } from "#jobs/schemas.ts";
import { RetryJobs } from "#permissions.ts";

interface Listed {
	readonly asked: string | undefined;
	readonly health: readonly (typeof QueueHealth.Type)[];
	readonly queues: readonly RegisteredQueue[];
}

function firstShown({ asked, health, queues }: Listed) {
	const failing = queues.find(({ name }) => failedJobs(health.find((each) => each.name === name)) > 0);
	return (queues.find(({ name }) => name === asked) ?? failing ?? queues[0])?.name ?? null;
}

function queueWords(queue: string, failed: number) {
	return `${nameTitle(queue)}${failed === 0 ? "" : ` (${failed} failed)`}`;
}

function queueCounts<M>(h: Html.H<M>, queue: string, counts: typeof QueueHealth.Type | undefined) {
	const shown =
		counts !== undefined
		&& Figures(h, [
			["Active", counts.activeCount],
			["Failed", failedJobs(counts)],
			["Queued", counts.queuedCount],
		]);
	return h.section
		.class("min-w-0 space-y-4")
		.attr("aria-label", "Queue counts")
		.children(h.h2.class("text-lg font-semibold wrap-anywhere").children(nameTitle(queue)), shown);
}

function runNow<M>(h: Html.H<M>, jobs: JobsClient, queue: string) {
	const now = Button(h, "Run now", {
		runs: send(
			jobs.runScheduleNow,
			{ queue },
			{ rejections: RUN_REJECTIONS, says: (job) => (Option.isSome(job) ? "Run requested." : "No run enqueued.") },
		),
		variant: "outline",
	});
	return Permitted(h, { part: now, permission: RetryJobs });
}

export const QueueBrowser = part("AdminQueues", {
	contract: JobsPage.contract,
	props: { asked: Schema.UndefinedOr(Schema.String), health: Schema.Array(QueueHealth), queues: Schema.Array(RegisteredQueue) },
	// The page stays on the queue it opened on, also when a retry leaves that one without a failure.
	starts: ({ asked, health, queues, set }, before) => before === undefined && set({ chosen: firstShown({ asked, health, queues }) }),
	state: { chosen: identity<string | null>(null) },
	view: (h, { api, chosen, health, queues, set }) => {
		function healthOf(asked: RegisteredQueue) {
			return health.find((each) => each.name === asked.name);
		}
		const queue = queues.find(({ name }) => name === chosen);
		if (queues.length === 0) {
			return EmptyState(h, "No queues or schedules registered.", { description: "A module names its queues in its server registration." });
		}
		if (queue === undefined) {
			return null;
		}
		const counts = healthOf(queue);
		const choice = Select(
			h,
			"Queue",
			queues.map((each) => [each.name, queueWords(each.name, failedJobs(healthOf(each)))]),
			{ onPick: (name) => set({ chosen: name }), value: queue.name },
		);
		return h.div
			.class("min-w-0 space-y-6")
			.children(
				h.div.class("flex flex-wrap items-end gap-3").children(choice, queue.schedule && h.div.key(queue.name).children(runNow(h, api, queue.name))),
				queueCounts(h, queue.name, counts),
				QueueLists(h, { key: queue.name, onlyCopies: counts?.failedCount === 0 && counts.deadLetteredCount > 0, queue }),
			);
	},
});

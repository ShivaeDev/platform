import { Option, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { EmptyState } from "@shivaedev/kit/EmptyState.ts";
import { Field } from "@shivaedev/kit/Field.ts";
import { Select } from "@shivaedev/kit/Select.ts";
import { failedJobs } from "#client/failedJobs.ts";
import { queueTitle } from "#client/queueTitle.ts";
import { figures } from "#client/ui/figures.ts";
import { outcomeButton } from "#client/ui/jobs/outcomeButton.ts";
import type { JobsClient } from "#client/ui/jobs/queueFailures.ts";
import { queueLists } from "#client/ui/jobs/queueLists.ts";
import { Permitted } from "#client/ui/Permitted.ts";
import { RegisteredQueue } from "#jobs/entry.ts";
import { QueueHealth } from "#jobs/schemas.ts";
import { RetryJobs } from "#permissions.ts";

const Message = UiSchema.TaggedEnum({ Chosen: { name: Schema.String } });
const Model = Schema.Struct({ chosen: Schema.NullOr(Schema.String) });
const Props = Schema.Struct({
	asked: Schema.UndefinedOr(Schema.String),
	health: Schema.Array(QueueHealth),
	queues: Schema.Array(RegisteredQueue),
});

function firstShown({ asked, health, queues }: typeof Props.Type) {
	const failing = queues.find(({ name }) => failedJobs(health.find((each) => each.name === name)) > 0);
	return (queues.find(({ name }) => name === asked) ?? failing ?? queues[0])?.name ?? null;
}

function queueOption<M>(h: Html.H<M>, queue: string, failed: number) {
	return h.option
		.key(queue)
		.attr("value", queue)
		.children(`${queueTitle(queue)}${failed === 0 ? "" : ` (${failed} failed)`}`);
}

function queueCounts<M>(h: Html.H<M>, queue: string, counts: typeof QueueHealth.Type | undefined) {
	const shown =
		counts !== undefined
		&& figures(h, [
			["Active", counts.activeCount],
			["Failed", failedJobs(counts)],
			["Queued", counts.queuedCount],
		]);
	return h.section
		.class("min-w-0 space-y-4")
		.attr("aria-label", "Queue counts")
		.children(h.h2.class("text-lg font-semibold wrap-anywhere").children(queueTitle(queue)), shown);
}

export function queueBrowser(jobs: JobsClient) {
	const Lists = queueLists(jobs);
	const runNowButton = outcomeButton({
		command: jobs.runScheduleNow,
		done: (job) => (Option.isSome(job) ? "Run requested." : "No run enqueued."),
		refused: "Could not run this schedule.",
		sending: "Requesting…",
		words: "Run now",
	});
	return Html.component({ message: Message, model: Model, name: "AdminQueues", props: Props }).make({
		// The page stays on the queue it opened on, also when a retry leaves that one without a failure.
		init: ($) => ({ chosen: firstShown($.props) }),
		update: { Chosen: ($, { name }) => $.set({ chosen: name }) },
		view: (h, { chosen }) => {
			const { health, queues } = h.props;
			function healthOf(asked: RegisteredQueue) {
				return health.find((each) => each.name === asked.name);
			}
			const queue = queues.find(({ name }) => name === chosen) ?? queues[0];
			if (queue === undefined) {
				return EmptyState(h, { description: "A module names its queues in its server registration.", title: "No queues or schedules registered." });
			}
			const counts = healthOf(queue);
			const choice = Select(h)
				.value(queue.name)
				.on("change", ({ value }) => Message.Chosen({ name: value }))
				.children(...queues.map((each) => queueOption(h, each.name, failedJobs(healthOf(each)))));
			const runNow = Permitted(h, { props: { permission: RetryJobs }, slots: { otherwise: h.span, part: runNowButton(h, { queue: queue.name }) } });
			return h.div
				.class("min-w-0 space-y-6")
				.children(
					h.div
						.class("flex flex-wrap items-end gap-3")
						.children(Field(h, { control: choice, label: "Queue", name: "queue" }), queue.schedule && h.div.key(queue.name).children(runNow)),
					queueCounts(h, queue.name, counts),
					Lists(h, { key: queue.name, props: { onlyCopies: counts?.failedCount === 0 && counts.deadLetteredCount > 0, queue } }),
				);
		},
	});
}

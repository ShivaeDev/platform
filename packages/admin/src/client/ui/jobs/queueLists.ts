import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Choices } from "@shivaedev/kit/Choices.ts";
import { jobDetail } from "#client/ui/jobs/detail.ts";
import { jobList } from "#client/ui/jobs/list.ts";
import type { JobsClient } from "#client/ui/jobs/queueFailures.ts";
import { runningList } from "#client/ui/jobs/runningList.ts";
import { RegisteredQueue } from "#jobs/entry.ts";

const Kind = Schema.Literals(["deadLettered", "failed", "running"]);
const LISTS = [
	["failed", "Failed"],
	["deadLettered", "Kept copies"],
	["running", "Running"],
] as const;
const Message = UiSchema.TaggedEnum({
	Chosen: { kind: Kind },
	Picked: { id: Schema.String },
	Turned: { cursors: Schema.Array(Schema.String) },
});

// The three lists of one queue. Each starts at its first page with nothing opened.
export function queueLists(jobs: JobsClient) {
	const Copies = jobList(jobs, "deadLettered");
	const Detail = jobDetail(jobs);
	const Failed = jobList(jobs, "failed");
	const Running = runningList(jobs);
	return Html.component({
		message: Message,
		model: Schema.Struct({ cursors: Schema.Array(Schema.String), kind: Kind, picked: Schema.NullOr(Schema.String) }),
		name: "AdminQueueLists",
		props: Schema.Struct({ onlyCopies: Schema.Boolean, queue: RegisteredQueue }),
	}).make({
		init: ($) => ({ cursors: [], kind: $.props.onlyCopies ? "deadLettered" : "failed", picked: null }),
		update: {
			Chosen: (_, { kind }) => ({ cursors: [], kind, picked: null }),
			Picked: ($, { id }) => $.evolve({ picked: id }),
			Turned: ($, { cursors }) => $.evolve({ cursors, picked: null }),
		},
		view: (h, { cursors, kind, picked }) => {
			const { queue } = h.props;
			const listed = {
				onEmit: {
					Picked: ({ id }: { readonly id: string }) => Message.Picked({ id }),
					WentBack: () => Message.Turned({ cursors: cursors.slice(0, -1) }),
					WentOn: ({ cursor }: { readonly cursor: string }) => Message.Turned({ cursors: [...cursors, cursor] }),
				},
				props: { cursors, picked, queue },
			};
			return h.div
				.class("min-w-0 space-y-4")
				.children(
					Choices(h, "Job lists", LISTS, { onPick: (chosen) => Message.Chosen({ kind: chosen }), value: kind }),
					h.section
						.attr("aria-label", "Job list")
						.children(kind === "failed" && Failed(h, listed), kind === "deadLettered" && Copies(h, listed), kind === "running" && Running(h, listed)),
					kind === "failed" && picked !== null && Detail(h, { key: picked, props: { id: picked, queue: queue.name } }),
				);
		},
	});
}

import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Tabs } from "@shivaedev/kit/Tabs.ts";
import { jobDetail } from "#client/ui/jobs/detail.ts";
import { jobList } from "#client/ui/jobs/list.ts";
import type { JobsClient } from "#client/ui/jobs/queueFailures.ts";
import { runningList } from "#client/ui/jobs/runningList.ts";
import { RegisteredQueue } from "#jobs/entry.ts";

const Kind = Schema.Literals(["deadLettered", "failed", "running"]);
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
			const detail = picked !== null && Detail(h, { key: picked, props: { id: picked, queue: queue.name } });
			return Tabs(h, {
				label: "Job lists",
				onSelect: (chosen) => Message.Chosen({ kind: chosen }),
				tabs: [
					{
						children: () => [h.div.class("grid grid-cols-[minmax(0,1fr)] gap-6").children(Failed(h, listed), detail)],
						label: "Failed",
						value: "failed",
					},
					{ children: () => [h.div.children(Copies(h, listed))], label: "Kept copies", value: "deadLettered" },
					{ children: () => [h.div.children(Running(h, listed))], label: "Running", value: "running" },
				],
				value: kind,
			});
		},
	});
}

import { identity, Schema } from "effect";
import { part } from "@shivaedev/client/ui/part.ts";
import { Choices } from "@shivaedev/kit/Choices.ts";
import { Copies, Failed } from "#client/ui/jobs/list.ts";
import { Running } from "#client/ui/jobs/Running.ts";
import { RegisteredQueue } from "#jobs/entry.ts";

const LISTS = [
	["failed", "Failed"],
	["deadLettered", "Kept copies"],
	["running", "Running"],
] as const;

// The three lists of one queue. Each starts at its first page with nothing opened.
export const QueueLists = part("AdminQueueLists", {
	props: { onlyCopies: Schema.Boolean, queue: RegisteredQueue },
	// The list stays the one it opened on, also when a retry leaves it empty.
	starts: ({ onlyCopies, set }, before) => before === undefined && set({ kind: onlyCopies ? "deadLettered" : "failed" }),
	state: { kind: identity<(typeof LISTS)[number][0] | null>(null) },
	view: (h, { kind, queue, set }) =>
		kind !== null
		&& h.div
			.class("min-w-0 space-y-4")
			.children(
				Choices(h, "Job lists", LISTS, { onPick: (chosen) => set({ kind: chosen }), value: kind }),
				kind === "failed" && Failed(h, { queue }),
				kind === "deadLettered" && Copies(h, { queue }),
				kind === "running" && Running(h, { queue }),
			),
});

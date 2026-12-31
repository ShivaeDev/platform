import type { Html } from "effect/ui/html";
import { CopyButton } from "#CopyButton.ts";
import type { Call } from "#Said.ts";

const STATES = { done: "Done", failed: "Failed", running: "Running", stopped: "Stopped", writing: "Preparing" } as const;

function json(value: unknown) {
	return typeof value === "string" ? value : (JSON.stringify(value, null, 2) ?? "");
}

function payload<M>(h: Html.H<M>, words: string, value: unknown) {
	const text = json(value);
	return h.div
		.class("chat-call-part")
		.children(
			h.div.class("chat-payload").children(h.p(words), CopyButton(h, { key: words, props: { text, words: `Copy ${words.toLowerCase()}` } })),
			h.pre(text),
		);
}

// What the agent did with a tool that has no drawing of its own, and how one ended that did not answer.
export function ToolCall<M>(h: Html.H<M>, call: Call) {
	const { state, title } = call;
	return h.details
		.class("chat-call")
		.attr("data-state", state)
		.children(
			h.summary(h.span.class("chat-call-name").children(title), h.span.class("chat-call-state").children(STATES[state])),
			state === "failed"
				&& h.div
					.class("chat-payload")
					.children(h.p(call.failure), CopyButton(h, { key: "error", props: { text: call.failure, words: "Copy error" } })),
			state !== "writing" && payload(h, "Question", call.params),
			state === "done" && payload(h, "Answer", call.result),
		);
}

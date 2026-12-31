import { Effect } from "effect";
import type { AgUiSchema } from "effect/ai";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";

// The server of an agent that says what the story lets it say, one event after the other. Everything up to `fetch` is real.
export function scriptedAda() {
	const asked: AgUiSchema.RunAgentInput[] = [];
	const hungUp: number[] = [];
	let line: ReadableStreamDefaultController<Uint8Array> | undefined;
	const fetch: typeof globalThis.fetch = (_input, init) => {
		const place = asked.push(JSON.parse(new TextDecoder().decode(init?.body instanceof Uint8Array ? init.body : undefined)));
		const stream = new ReadableStream<Uint8Array>({
			cancel: () => {
				hungUp.push(place);
				line = undefined;
			},
			start: (controller) => {
				line = controller;
			},
		});
		return Promise.resolve(new Response(stream, { headers: { "content-type": "text/event-stream" } }));
	};
	// Nobody hears it any more once the answer is stopped.
	function sends(text: string) {
		return Effect.andThen(
			Effect.sync(() => line?.enqueue(new TextEncoder().encode(text))),
			painted,
		);
	}
	function says(...events: readonly AgUiSchema.Event[]) {
		return sends(events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(""));
	}
	const begun = new Set<string>();
	function begins(id: string): readonly AgUiSchema.Event[] {
		const isNew = !begun.has(id);
		begun.add(id);
		return isNew ? [{ messageId: id, role: "assistant", type: "TEXT_MESSAGE_START" }] : [];
	}
	function half(id: string, toolCallName: string, delta: string) {
		return says({ toolCallId: id, toolCallName, type: "TOOL_CALL_START" }, { delta, toolCallId: id, type: "TOOL_CALL_ARGS" });
	}
	return {
		along: () => asked.map(({ forwardedProps }) => forwardedProps),
		fetch,
		verbs: {
			asked: () => asked.map(({ messages }) => messages.map((message) => [message.role, "content" in message ? message.content : ""])),
			breaksOff: () =>
				Effect.andThen(
					Effect.sync(() => line?.error(new Error("The connection is gone."))),
					painted,
				),
			calls: (id: string, name: string, params: unknown) =>
				Effect.andThen(half(id, name, JSON.stringify(params)), says({ toolCallId: id, type: "TOOL_CALL_END" })),
			ends: () => says({ runId: "r", threadId: "t", type: "RUN_FINISHED" }),
			finds: (id: string, content: string) => says({ content, messageId: `${id}-found`, toolCallId: id, type: "TOOL_CALL_RESULT" }),
			half,
			hungUp: () => hungUp,
			keepsOpen: () => sends(": keepalive\n\n"),
			writes: (id: string, ...words: readonly string[]) =>
				says(...begins(id), ...words.map((delta) => ({ delta, messageId: id, type: "TEXT_MESSAGE_CONTENT" }) as const)),
		},
	};
}

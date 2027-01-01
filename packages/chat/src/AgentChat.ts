import type { AtomRegistry } from "effect/reactivity";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { drawingsOf, type NeedsOf, type ToolDrawing, type Tools } from "#agent/drawings.ts";
import { partOf } from "#agent/partOf.ts";
import type { Agent } from "#agent.ts";
import { conversationView } from "#chat/conversationView.ts";
import type { Drawn } from "#Drawn.ts";
import type { Said } from "#Said.ts";
import { Listening } from "#talk/Listening.ts";

export interface AgentChatOptions<Empty> {
	readonly empty?: Empty | undefined;
	// What the agent gets along with each question. The server reads it under this name.
	readonly forwardedProps?: unknown;
	readonly placeholder?: string | undefined;
	readonly suggests?: readonly string[] | undefined;
}

function doing(name: string, last: Said | undefined) {
	const part = last?.mine === false ? last.parts.at(-1) : undefined;
	if (part === undefined) {
		return `${name} is thinking…`;
	}
	if (part._tag !== "Call") {
		return `${name} is writing…`;
	}
	return part.call.state === "running" ? `${name} is using ${part.call.title}…` : `${name} is working…`;
}

function textOf({ parts }: Said) {
	return parts.map((part) => (part._tag === "Text" ? part.text : ""));
}

// A conversation with an agent. `contents` says how the calls of its tools look. One without a drawing, or one that did not work, shows the name of
// the tool, what it was asked and what came of it.
export function AgentChat<
	M,
	Calls extends object,
	R,
	Each extends ToolDrawing<unknown> | false = never,
	const Empty extends Drawn<M, unknown> = never,
>(
	h: Html.H<M>,
	{ "~chat": { asks, does, name, page, talk, tools } }: Agent<Calls, R>,
	{ empty, forwardedProps, placeholder, suggests }: AgentChatOptions<Empty> = {},
	contents?: (tool: Tools<M, Calls>) => readonly Each[],
): View.Content<M, AtomRegistry.AtomRegistry | NeedsOf<Each> | R | View.Requirements<Empty>> {
	const part = partOf(h, {
		drawings: drawingsOf(Object.keys(tools), contents),
		page,
		stops: (id) => trusted(does({ _tag: "StopCall", id })),
	});
	return Listening(h, {
		key: name,
		props: { talk },
		view: ({ failure, said, stopped, working }) =>
			conversationView(
				h,
				name,
				said,
				{
					empty,
					failure: failure !== undefined && [failure, Button(h, "Try again", { runs: asks({ _tag: "Retry" }, forwardedProps) })],
					key: name,
					mine: ({ mine }) => mine,
					placeholder,
					runs: (message) => asks({ _tag: "Ask", ...message }, forwardedProps),
					suggests: said.length === 0 ? suggests : undefined,
					working: working && doing(name, said.at(-1)),
				},
				(each) => (each.mine ? textOf(each) : each.parts.map(part)),
				{ stopped, stops: does({ _tag: "Stop" }) },
			),
	});
}

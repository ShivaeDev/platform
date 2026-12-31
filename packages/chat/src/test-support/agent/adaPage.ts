import { Deferred, Effect, Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";
import { AgentChat } from "#AgentChat.ts";
import { agent } from "#agent.ts";
import { pageTools, ServerTools } from "#test/agent/tools.ts";

const Message = UiSchema.TaggedEnum({ Hurried: {}, Turned: {} });

const Answer = Command.make(
	"Answer",
	{ args: { answer: Schema.declare((value): value is Deferred.Deferred<boolean> => Deferred.isDeferred(value)) } },
	({ answer }) => Effect.as(Deferred.succeed(answer, true), Component.noop),
);

// A drawing with a mistake in it, which only shows once a note is empty.
function shown(note: string) {
	if (note === "") {
		throw new Error("A note without words");
	}
	return note;
}

// A page to talk to Ada on. `drawn` counts how often the page and its notes are drawn.
export function adaPage(drawn: { notes: number; page: number }) {
	const Ada = agent("Ada", "/api/ada", { browser: pageTools, tools: ServerTools });
	return Html.component({
		message: Message,
		model: Schema.Struct({ away: Schema.Boolean, mood: Schema.String }),
		name: "AdaPage",
		reads: { ada: Ada },
	}).make({
		init: () => ({ away: false, mood: "calm" }),
		update: {
			Hurried: ($) => $.evolve({ mood: "in a hurry" }),
			Turned: ($) => $.evolve({ away: !$.model.away }),
		},
		view: (h, { away, mood }) => {
			drawn.page += 1;
			const chat = AgentChat(
				h,
				Ada,
				{ empty: "Ask Ada", forwardedProps: { mood, nothing: undefined, since: new Date(0) }, suggests: ["What did I plan?"] },
				(tool) => [
					tool.findNotes(
						({ params, result }) => {
							drawn.notes += 1;
							return h.p(`Notes about ${params.about}: ${result.map(shown).join(", ")}`);
						},
						{ running: ({ params }) => `Notes about ${params.about}: looking` },
					),
					tool.codeOf(({ params, result }) => `${params.door} opens with ${result}, says the page ${mood}`),
					tool.walk(({ result }) => [`Walked ${result.steps}`, Button(h, "Turn from here").on("click", Message.Turned())], {
						running: ({ progress }) => `Walked ${progress ?? "nowhere"}`,
					}),
					tool.publish(({ params, result }) => (result ? `Published ${params.title}` : `Kept ${params.title}`), {
						running: ({ params, progress }) => [
							`Publish ${params.title}?`,
							progress !== undefined && Button(h, `Yes, ${params.title}`, { runs: Answer.make({ answer: progress }) }),
						],
					}),
				],
			);
			return h.main(
				Button(h, "Turn the page").on("click", Message.Turned()),
				Button(h, "Hurry").on("click", Message.Hurried()),
				Button(h, "New conversation", { runs: Ada.clear() }),
				h.output(h.reads.ada.working ? "Ada works" : "Ada waits"),
				away ? h.p("Another page") : chat,
			);
		},
	});
}

import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Button } from "#Button.ts";
import { EmptyState } from "#EmptyState.ts";
import { Failure } from "#Failure.ts";
import { Loading } from "#Loading.ts";

const Message = UiSchema.TaggedEnum({ Answered: {}, Failed: {}, Retried: {} });

export const ListPage = Html.component({
	message: Message,
	model: Schema.Struct({ state: Schema.Literals(["empty", "failed", "loading", "retrying"]), tries: Schema.Int }),
	name: "ListPage",
}).make({
	init: () => ({ state: "loading", tries: 0 }),
	update: {
		Answered: ($) => $.evolve({ state: "empty" }),
		Failed: ($) => $.evolve({ state: "failed" }),
		Retried: ($) => $.evolve({ state: "retrying", tries: $.model.tries + 1 }),
	},
	view: (h, { state, tries }) =>
		h.div(
			state === "loading" && Loading(h, { label: "Loading your notes…", whole: true }),
			(state === "failed" || state === "retrying")
				&& Failure(h, {
					heading: "Your notes",
					message: "The notes did not load",
					retry: Message.Retried(),
					retrying: state === "retrying",
					whole: true,
				}),
			state === "empty"
				&& EmptyState(h, { description: "What you write appears here", title: "No notes yet" }).children(Button(h).children("Write one")),
			h.output(`${tries} tries`),
			h.button.attr("type", "button").on("click", Message.Failed()).children("The server is away"),
			h.button.attr("type", "button").on("click", Message.Answered()).children("The server answers"),
		),
});

import { Option, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { live } from "@shivaedev/client/ui/live.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";

const Message = UiSchema.TaggedEnum({ Answered: {}, Asked: {} });

export function helpPage({ notes }: NotesApi) {
	const ask = sends(notes.add, {
		failures: { ItemRepeated: "message", TitleTaken: "message" },
		onFailure: () => Message.Answered(),
		onSuccess: () => Message.Answered(),
	});
	return Html.component({
		message: Message,
		model: Schema.Struct({ asking: Schema.Boolean }),
		name: "HelpPage",
		reads: { mine: { provider: live(notes.list), select: () => undefined } },
	}).make({
		init: () => ({ asking: false }),
		update: {
			Answered: ($) => $.set({ asking: false }),
			Asked: ($) => $.set({ asking: true }).run(ask({ items: [], notebook: "Home", title: "How do I start?" })),
		},
		view: (h, { asking }) =>
			h.main(
				h.h1("How it works"),
				h.p(
					Option.match(AsyncResult.value(h.reads.mine), {
						onNone: () => "Sign in to see your notes.",
						onSome: ({ length }) => `You have ${length} notes.`,
					}),
				),
				h.button
					.attrs({ "aria-busy": `${asking}`, type: "button" })
					.on("click", Message.Asked())
					.children("Ask a question"),
			),
	});
}

import { type Effect, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import type { SendServices } from "@shivaedev/client/ui/Sending.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import { Button } from "@shivaedev/kit/Button.ts";

const Message = UiSchema.TaggedEnum({ Done: { words: Schema.String }, Pressed: {}, Refused: {} });

interface Asked<TInput, A, E> {
	readonly command: { readonly name: string; readonly run: (input: TInput) => Effect.Effect<A, E, SendServices> };
	readonly done: (value: A) => string;
	readonly refused: string;
	readonly sending: string;
	readonly words: string;
}

// A button that sends one command and says beside itself how that ended.
export function outcomeButton<TInput, A, E>({ command, done, refused, sending, words }: Asked<TInput, A, E>) {
	const ask = sends(command, {
		onFailure: () => Message.Refused(),
		onSuccess: (value) => Message.Done({ words: done(value) }),
		silent: true,
	});
	const Component = Html.component({
		message: Message,
		model: Schema.Struct({ ended: Schema.NullOr(Schema.Literals(["done", "refused"])), said: Schema.String, waiting: Schema.Boolean }),
		name: `Admin${command.name}`,
		props: Schema.Struct({ input: Schema.Any }),
	}).make({
		init: () => ({ ended: null, said: "", waiting: false }),
		update: {
			Done: (_, { words: said }) => ({ ended: "done", said, waiting: false }) as const,
			Pressed: ($) => ($.model.waiting ? $.model : $.set({ ended: null, said: "", waiting: true }).run(ask($.props.input))),
			Refused: () => ({ ended: "refused", said: refused, waiting: false }) as const,
		},
		view: (h, { ended, said, waiting }) =>
			h.div.class("flex flex-wrap items-center gap-3").children(
				Button(h, { variant: "outline" })
					.attr("aria-disabled", waiting ? "true" : undefined)
					.on("click", Message.Pressed())
					.children(waiting ? sending : words),
				ended !== null
					&& h.p
						.class(`text-sm ${ended === "refused" ? "text-destructive" : "text-muted-foreground"}`)
						.attr("role", ended === "refused" ? "alert" : "status")
						.children(said),
			),
	});
	return <M>(h: Html.H<M>, input: TInput) => Component(h, { props: { input } });
}

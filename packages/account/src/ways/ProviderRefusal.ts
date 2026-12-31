import { Effect, Schema } from "effect";
import { Command, Component, Router, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { refusalWords } from "#ways/refusalWords.ts";

const Message = UiSchema.TaggedEnum({ CompletedReadError: { error: Schema.NullOr(Schema.String) } });

class ReadError extends Command.Service<ReadError>()("@shivaedev/account/ReadError", { success: Message }) {
	static readonly layer = this.toLayer(
		Effect.map(
			Router.Router,
			(router) => () =>
				Effect.sync(() => Message.CompletedReadError({ error: new URL(router.location().url, "http://origin.invalid").searchParams.get("error") })),
		),
	);
}

// For a page whose route is the app's own, so that nobody has to declare `error` there.
export const ProviderRefusal = Html.component({
	message: Message,
	model: Schema.Struct({ error: Schema.NullOr(Schema.String) }),
	name: "ProviderRefusal",
})
	.make({
		init: ($) => $.set({ error: null }).run(ReadError.make()),
		update: (_, { error }) => ({ error }),
		view: (h, { error }) => {
			const words = refusalWords(error);
			return words === undefined ? h.div.attr("hidden", "") : h.p.class("kit-error").attr("role", "alert").children(words);
		},
	})
	.pipe(Component.provide(ReadError.layer));

import { pieces } from "#effectui/helpers/ui.ts";
import { Effect, Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { BrowserHost, Html } from "effect/ui/html";

const Mine = UiSchema.TaggedEnum({ Clicked: {}, Done: {} });
class Save extends Command.Service<Save>()("Save", { success: Mine }) {
	static readonly live = this.toLayer(Effect.succeed(() => Effect.succeed(Mine.Done())));
}
const define = { message: Mine, model: Schema.Null, name: "Child" } as const;
const Child = Html.component(define).make({
	init: () => null,
	update: { Clicked: ($) => $.run(Save.make()), Done: ($) => $.model },
	view: (h) => h.button.on("click", Mine.Clicked()).children("child"),
});
const page = { message: Mine, model: Schema.Null, name: "Page" } as const;
const quiet = { init: () => null, update: { Clicked: ($: { readonly model: null }) => $.model, Done: ($: { readonly model: null }) => $.model } };

export const Helped = Html.component(page).make({
	...quiet,
	view: (h) => {
		const ui = pieces(h);
		return ui.column(ui.row(ui.hint("x"), Child(h, {})));
	},
});
export const mountHelped = Effect.scoped(
	Effect.asVoid(Effect.provide(Effect.void, BrowserHost.mount(Helped, {}, document.body))),
) satisfies Effect.Effect<void, unknown>;
void Component;

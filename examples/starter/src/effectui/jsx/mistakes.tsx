/* @jsxImportSource #jsx */
import { Effect, Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { BrowserHost, Html } from "effect/ui/html";
import { jsxTags } from "#effectui/jsx/runtime.ts";

const Mine = UiSchema.TaggedEnum({ Clicked: {}, Done: {} });
const Other = UiSchema.TaggedEnum({ Elsewhere: {} });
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

export const Builder = Html.component(page).make({ ...quiet, view: (h) => h.div(Child(h, {})) });
export const Jsx = Html.component(page).make({
	...quiet,
	view: (h) => {
		const ui = jsxTags(h);
		return <ui.div>{Child(h, {})}</ui.div>;
	},
});
export const wrongMessage = Html.component(page).make({
	...quiet,
	view: (h) => {
		const ui = jsxTags(h);
		return <ui.button onclick={Other.Elsewhere()}>x</ui.button>;
	},
});
export const wrongEvent = Html.component(page).make({
	...quiet,
	view: (h) => {
		const ui = jsxTags(h);
		return <ui.p onclik={Mine.Clicked()}>x</ui.p>;
	},
});
export const mountBuilder = Effect.scoped(
	Effect.asVoid(Effect.provide(Effect.void, BrowserHost.mount(Builder, {}, document.body))),
) satisfies Effect.Effect<void, unknown>;
export const mountJsx = Effect.scoped(Effect.asVoid(Effect.provide(Effect.void, BrowserHost.mount(Jsx, {}, document.body)))) satisfies Effect.Effect<
	void,
	unknown
>;
void Component;

import { Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { GoBack } from "#ui/GoBack.ts";

const Message = UiSchema.TaggedEnum({ Pressed: {} });

const Way = Html.component({
	message: Message,
	model: Schema.Null,
	name: "BackLink",
	props: Schema.Struct({ href: Schema.String }),
	slots: ["link"],
}).make({
	init: () => null,
	update: ($) => $.run(GoBack.make({ href: $.props.href }).pipe(Command.asNoop)),
	view: (h) =>
		h.span
			.attr("style", "display:contents")
			.on("click", ({ ctrl, meta, shift }) => (ctrl || meta || shift ? undefined : Message.Pressed()), { preventDefault: true })
			.children(h.slots.link),
});

interface Linked<TArgs extends readonly unknown[]> {
	readonly href: (...to: TArgs) => string;
}

// Leads back to where somebody came from, with its filter and its place. Whoever came by a link from outside goes to `page`.
export function backLink<M, TArgs extends readonly unknown[]>(h: Html.H<M>, page: Linked<TArgs>, ...to: TArgs) {
	const href = page.href(...to);
	return h.a.attr("href", href).forward((link) => h.span.attr("style", "display:contents").children(Way(h, { props: { href }, slots: { link } })));
}

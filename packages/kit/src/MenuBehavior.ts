import { Schema } from "effect";
import { type Component, Mount, UiSchema, type View } from "effect/ui";
import { Html, HtmlCommand } from "effect/ui/html";
import { Dismissal, Menu as HeadlessMenu, MenuItem } from "effect/ui/kit";

const Message = UiSchema.TaggedEnum({
	Asked: { open: Schema.Boolean },
	Closed: { value: Schema.String },
	Ignored: {},
	Picked: { value: Schema.String },
});
const Events = UiSchema.TaggedEnum({ Picked: { value: Schema.String } });

// Named, because the types of Effect's items lead to a module that Effect keeps to itself, and spelled out they reach an app as any.
export interface MenuParts extends Component.Headless.Parts<typeof HeadlessMenu> {
	readonly back: View.Part<"div", []>;
}

export const MenuBehavior = Html.component({
	events: Events,
	message: Message,
	model: Schema.Struct({ open: Schema.Boolean }),
	name: "Menu",
	props: Schema.Struct({ align: Schema.optional(Schema.Literals(["start", "end"])), items: Schema.Array(MenuItem) }),
	restore: false,
}).make({
	init: () => ({ open: false }),
	parts: (p, { open }) =>
		p.child(HeadlessMenu, {
			onEmit: {
				Highlighted: () => Message.Ignored(),
				Picked: ({ value }) => Message.Picked({ value }),
				RequestedClose: () => Message.Asked({ open: false }),
				RequestedOpen: () => Message.Asked({ open: true }),
				RequestedQuery: () => Message.Ignored(),
				Settled: () => Message.Ignored(),
			},
			parts: (menu): MenuParts => ({
				...menu,
				back: p.part("div", (b) =>
					open ? b.onMount(Dismissal.TrackDismissal({ reasons: ["close-watcher"] }).pipe(Mount.map(() => Message.Asked({ open: false })))) : b,
				),
			}),
			props: { align: p.props.align ?? "start", items: p.props.items, open, sideOffset: 4 },
		}),
	update: {
		Asked: ($, { open }) => $.set({ open }),
		Closed: ($, { value }) => $.emit(Events.Picked({ value })),
		Ignored: ($) => $.model,
		// The focus is back on the button by then, so what the pick opens returns it there.
		Picked: ($, { value }) => $.run(HtmlCommand.waitForPaint(() => Message.Closed({ value }))),
	},
});

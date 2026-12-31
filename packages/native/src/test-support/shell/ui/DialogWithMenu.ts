import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html, HtmlSubscription } from "effect/ui/html";

const Message = UiSchema.TaggedEnum({ Chose: {}, Closed: {}, Moved: {} });

// Like Radix, it hides the open dialog from screen readers while the menu inside it is open, and Escape closes the upper of the two.
export const DialogWithMenu = Html.component({
	message: Message,
	model: Schema.Struct({ open: Schema.Array(Schema.Literals(["dialog", "menu"])) }),
	name: "DialogWithMenu",
}).make({
	init: () => ({ open: [] }),
	subscriptions: ({ model }) =>
		model.open.length === 0 ? [] : [HtmlSubscription.keySequences([{ key: "Escape", message: Message.Closed(), whileTyping: true }])],
	update: {
		Chose: ($) => $.set({ open: ["dialog", "menu"] }),
		Closed: ($) => $.set({ open: $.model.open.slice(0, -1) }),
		Moved: ($) => $.set({ open: ["dialog"] }),
	},
	view: (h, { open }) =>
		h.div(
			h.button.attr("type", "button").on("click", Message.Moved()).children("Move"),
			open.includes("dialog")
				&& h.div
					.attrs({ "aria-label": "Move the note", "data-open": "true", role: "dialog", ...(open.includes("menu") ? { "aria-hidden": "true" } : {}) })
					.children(h.button.attr("type", "button").on("click", Message.Chose()).children("Choose a list")),
			open.includes("menu") && h.div.attrs({ "aria-label": "Lists", "data-open": "true", role: "menu" }),
		),
});

import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html, HtmlSubscription } from "effect/ui/html";

const CLOSED = {
	display: { style: "display: none" },
	inert: { inert: "", style: "transform: translateY(100%)" },
	opacity: { style: "opacity: 0" },
	visibility: { style: "visibility: hidden" },
} as const;

const Message = UiSchema.TaggedEnum({ Closed: {}, Opened: {} });

// How the dialogs of an application differ for the back gesture: what they tell assistive technology, how they hide and whether Escape closes them.
export const OwnDialog = Html.component({
	message: Message,
	model: Schema.Struct({ open: Schema.Boolean }),
	name: "OwnDialog",
	props: Schema.Struct({
		button: Schema.String,
		closed: Schema.optional(Schema.Literals(["display", "inert", "opacity", "visibility"])),
		ignoresEscape: Schema.optional(Schema.Boolean),
		label: Schema.String,
		leavesPageUsable: Schema.optional(Schema.Boolean),
		role: Schema.Literals(["alertdialog", "dialog"]),
	}),
}).make({
	init: () => ({ open: false }),
	subscriptions: ({ model, props }) =>
		model.open && props.ignoresEscape !== true
			? [HtmlSubscription.keySequences([{ key: "Escape", message: Message.Closed(), whileTyping: true }])]
			: [],
	update: { Closed: ($) => $.set({ open: false }), Opened: ($) => $.set({ open: true }) },
	view: (h, { open }) => {
		const { button, closed, label, leavesPageUsable, role } = h.props;
		const hides = open || closed === undefined ? {} : CLOSED[closed];
		return h.div(
			h.button.attr("type", "button").on("click", Message.Opened()).children(button),
			(open || closed !== undefined)
				&& h.div.attrs({
					"aria-label": label,
					"aria-modal": leavesPageUsable === true ? "false" : undefined,
					"data-open": `${open}`,
					role,
					...hides,
				}),
		);
	},
});

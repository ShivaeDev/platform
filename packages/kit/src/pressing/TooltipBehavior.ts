import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Tooltip as HeadlessTooltip } from "effect/ui/kit";

const Message = UiSchema.TaggedEnum({ Asked: { open: Schema.Boolean }, Pressed: {} });

export const TooltipBehavior = Html.component({
	message: Message,
	// How often it was pressed while it shows, so a screen reader hears the words again with every press.
	model: Schema.Struct({ open: Schema.Boolean, presses: Schema.Int }),
	name: "Tooltip",
	props: Schema.Struct({ describes: Schema.Boolean, onPress: Schema.Boolean }),
	restore: false,
}).make({
	init: () => ({ open: false, presses: 0 }),
	parts: (p, { open, presses }) =>
		p.child(HeadlessTooltip, {
			onEmit: {
				RequestedClose: () => Message.Asked({ open: false }),
				RequestedOpen: () => Message.Asked({ open: true }),
			},
			// A press on what is disabled has no other answer, and a finger has no other way to hear why.
			parts: (tooltip) => ({
				...tooltip,
				presses,
				trigger: p.part(tooltip.trigger, (b) => (p.props.onPress ? b.on("click", Message.Pressed()) : b)),
			}),
			props: { closeOnClick: !p.props.onPress, delay: 300, describesTrigger: p.props.describes, open, sideOffset: 6 },
		}),
	update: {
		Asked: ($, { open }) => $.set({ open, presses: open ? $.model.presses : 0 }),
		Pressed: ($) => $.set({ open: true, presses: $.model.presses + 1 }),
	},
});

import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Tooltip as HeadlessTooltip, TooltipAlign, TooltipSide } from "effect/ui/kit";

const Message = UiSchema.TaggedEnum({ Asked: { open: Schema.Boolean } });

export const TooltipBehavior = Html.component({
	message: Message,
	model: Schema.Struct({ open: Schema.Boolean }),
	name: "Tooltip",
	props: Schema.Struct({ align: Schema.optional(TooltipAlign), side: Schema.optional(TooltipSide) }),
	restore: false,
}).make({
	init: () => ({ open: false }),
	parts: (p, { open }) =>
		p.child(HeadlessTooltip, {
			onEmit: {
				RequestedClose: () => Message.Asked({ open: false }),
				RequestedOpen: () => Message.Asked({ open: true }),
			},
			parts: (tooltip) => tooltip,
			props: { ...p.props, delay: 300, describesTrigger: true, open, sideOffset: 6 },
		}),
	update: { Asked: ($, { open }) => $.set({ open }) },
});

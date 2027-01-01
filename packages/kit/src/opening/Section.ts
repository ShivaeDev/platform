import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const Message = UiSchema.TaggedEnum({ Toggled: { open: Schema.Boolean } });

// Keeps what somebody opened, also for Back. The browser still opens it, and finds what stands in it.
export const Section = Html.component({
	message: Message,
	model: Schema.Struct({ open: Schema.Boolean }),
	name: "Section",
	props: Schema.Struct({ open: Schema.Boolean }),
}).make({
	init: ({ props }) => ({ open: props.open }),
	parts: (p, { open }) => ({
		root: p.part("details", (details) => details.open(open).on("toggle", ({ open: to }) => Message.Toggled({ open: to }))),
	}),
	update: { Toggled: (_, { open }) => ({ open }) },
});

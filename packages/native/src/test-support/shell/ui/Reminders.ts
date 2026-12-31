import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { NotificationSection } from "#client/ui/NotificationSection.ts";

const Message = UiSchema.TaggedEnum({ Pressed: {} });

const Time = Html.component({ message: Message, model: Schema.Struct({ hour: Schema.Int }), name: "Time" }).make({
	init: () => ({ hour: 8 }),
	update: ($) => $.set({ hour: $.model.hour + 1 }),
	view: (h, { hour }) => h.button.attr("type", "button").on("click", Message.Pressed()).children(`At ${hour}`),
});

// Reminders have a time, and tips get one too once somebody asks for it.
export const Reminders = Html.component({ message: Message, model: Schema.Struct({ tips: Schema.Boolean }), name: "Reminders" }).make({
	init: () => ({ tips: false }),
	update: ($) => $.set({ tips: true }),
	view: (h, { tips }) =>
		h.div(
			NotificationSection(h, { below: { reminders: Time(h, {}), ...(tips ? { tips: Time(h, {}) } : {}) } }),
			h.button.attr("type", "button").on("click", Message.Pressed()).children("Tips at a time"),
		),
});

import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

// Closing starts a fade, at whose end the dialog is still in the page.
export const FadingDialog = Html.component({
	message: UiSchema.TaggedEnum({ Closed: {}, Opened: {} }),
	model: Schema.Literals(["away", "fading", "open"]),
	name: "FadingDialog",
}).make({
	init: () => "away",
	update: { Closed: () => "fading", Opened: () => "open" },
	view: (h, shown) =>
		h.div(
			h.button.on("click", { _tag: "Opened" }).children("Filter"),
			shown !== "away"
				&& h.div
					.attrs({
						"aria-label": "Filter the notes",
						"data-fading": shown === "fading" ? "" : undefined,
						role: "dialog",
						style: `opacity: ${shown === "fading" ? 0 : 1}`,
					})
					.children(h.button.on("click", { _tag: "Closed" }).children("Done")),
		),
});

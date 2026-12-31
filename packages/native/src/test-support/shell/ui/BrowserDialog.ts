import { Effect, Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const SHARE = "share-notes";

const Message = UiSchema.TaggedEnum({ Pressed: {}, Shown: {} });

class ShowModal extends Command.Service<ShowModal>()("ShowModal", { success: Message }) {
	static readonly layer = this.toLayer(() =>
		Effect.sync(() => {
			const dialog = document.getElementById(SHARE);
			if (dialog instanceof HTMLDialogElement) {
				dialog.showModal();
			}
			return Message.Shown();
		}),
	);
}

export const BrowserDialog = Html.component({ message: Message, model: Schema.Null, name: "BrowserDialog" })
	.make({
		init: () => null,
		update: { Pressed: ($) => $.run(ShowModal.make()), Shown: ($) => $.model },
		view: (h) =>
			h.div(
				h.button.attr("type", "button").on("click", Message.Pressed()).children("Share"),
				h.dialog.attrs({ "aria-label": "Share your notes", id: SHARE }),
			),
	})
	.pipe(Component.provide(ShowModal.layer));

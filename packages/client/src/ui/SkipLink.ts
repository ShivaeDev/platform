import { Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { focusMain } from "#ui/focusMain.ts";

const Message = UiSchema.TaggedEnum({ Blurred: {}, Focused: {}, Pressed: {} });
const HIDDEN = "position:fixed;inset:0 auto auto 0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)";
const SHOWN =
	"position:fixed;z-index:100;inset:calc(.5rem + env(safe-area-inset-top)) auto auto .5rem;padding:.75rem 1rem;background:Canvas;color:CanvasText;border:2px solid";

const FocusMain = Command.make("FocusMain", {}, () => focusMain);

// The first stop of the Tab key on every page: past the menu, to the page's `main`. A `#main` link cannot do it, because the router scrolls
// to a place in the page and leaves the focus where it was.
export const SkipLink = Html.component({ message: Message, model: Schema.Struct({ shown: Schema.Boolean }), name: "SkipLink" }).make({
	init: () => ({ shown: false }),
	update: {
		Blurred: () => ({ shown: false }),
		Focused: () => ({ shown: true }),
		Pressed: ($) => $.run(FocusMain.make().pipe(Command.asNoop)),
	},
	view: (h, { shown }) =>
		h.a
			.attrs({ href: "#main", style: shown ? SHOWN : HIDDEN })
			.on("focus", Message.Focused())
			.on("blur", Message.Blurred())
			.on("click", Message.Pressed(), { preventDefault: true })
			.children("Skip to content"),
});

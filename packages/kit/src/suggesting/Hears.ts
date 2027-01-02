import { Schema, Stream } from "effect";
import { Mount, UiSchema } from "effect/ui";

export const Hears = UiSchema.TaggedEnum({
	Closed: {},
	Drawn: {},
	Highlighted: { at: Schema.Number },
	MovedCaret: { caret: Schema.Number },
	Scrolled: { scrolled: Schema.Number },
	Took: { at: Schema.Number },
	Wrote: { caret: Schema.Number, text: Schema.String },
});

function caretOf({ selectionEnd, selectionStart }: HTMLInputElement) {
	return selectionStart !== null && selectionStart === selectionEnd ? selectionStart : -1;
}

// Not with `on("input")`: this hears of a letter before the page does, and would draw the box once more with the text from before it, which
// takes away what Ctrl+Z goes back to. A mount is told after the page.
export const HearsWriting = Mount.makeStream("Suggesting.hearsWriting", {}, (box: HTMLInputElement) =>
	Stream.map(Stream.fromEventListener(box, "input"), () => Hears.Wrote({ caret: caretOf(box), text: box.value })).pipe(
		Stream.merge(Stream.map(Stream.fromEventListener(box, "selectionchange"), () => Hears.MovedCaret({ caret: caretOf(box) }))),
		Stream.merge(Stream.map(Stream.fromEventListener(box, "scroll"), () => Hears.Scrolled({ scrolled: box.scrollTop }))),
	),
);

import { Effect, Option, Schema } from "effect";
import { Command, Component, Renderer } from "effect/ui";
import { Html } from "effect/ui/html";

export const suggestingBox = Html.ref("SuggestingBox", "input");

const Piece = Schema.Struct({ before: Schema.String, end: Schema.Number, start: Schema.Number, text: Schema.String });

// Only this old way of writing counts as the person's own typing: Ctrl+Z takes it back, and whoever listens to the box hears an `input`.
function insert(box: HTMLInputElement, { before, end, start, text }: typeof Piece.Type) {
	// A save may have emptied the box since, and whoever writes fast is some letters on already.
	if (!box.value.startsWith(before.slice(0, end))) {
		return;
	}
	const since = (box.selectionEnd ?? end) - end;
	box.focus();
	box.setSelectionRange(start, end);
	box.ownerDocument.execCommand("insertText", false, text);
	if (since > 0) {
		box.setSelectionRange(start + text.length + since, start + text.length + since);
	}
}

export const Inserts = Command.make("Suggesting.Inserts", { args: Piece.fields }, (piece) =>
	Renderer.Refs.use((refs) => refs.lookup(suggestingBox)).pipe(Effect.map(Option.map((box) => insert(box, piece))), Effect.as(Component.noop)),
);

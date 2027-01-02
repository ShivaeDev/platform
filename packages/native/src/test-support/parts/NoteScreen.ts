import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { canShare, share } from "#client/share.ts";
import { LightTap } from "#client/ui/LightTap.ts";

const shareNote = { name: "ShareNote", run: (_: object) => share({ text: "Buy milk", url: "https://notes.example.com/notes/1" }) };

const SaveNote = Html.component({
	message: UiSchema.TaggedEnum({ Saved: {} }),
	model: Schema.Struct({ saved: Schema.Int }),
	name: "SaveNote",
}).make({
	init: () => ({ saved: 0 }),
	update: ($) => $.evolve({ saved: (saved) => saved + 1 }).run(LightTap.make()),
	view: (h, { saved }) => h.div(h.button.on("click", { _tag: "Saved" }).children("Save note"), h.output(`${saved} saved`)),
});

// One screen of the notes app, the same on the web and on a phone.
export function NoteScreen<M>(h: Html.H<M>) {
	return h.div(
		SaveNote(h, {}),
		canShare() && Button(h, "Share note", { runs: send(shareNote, {}, { rejections: { NativeFailed: () => "Could not share" } }) }),
	);
}

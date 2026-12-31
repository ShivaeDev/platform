import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { CheckIcon } from "@shivaedev/icon/CheckIcon.ts";
import { CopyIcon } from "@shivaedev/icon/CopyIcon.ts";
import { Button } from "@shivaedev/kit/Button.ts";

const Message = UiSchema.TaggedEnum({ Copied: { how: Schema.Literals(["copied", "refused"]) }, Pressed: {}, Rested: {} });

const Copy = Command.make("Chat.copy", { args: { text: Schema.String } }, ({ text }) =>
	Effect.tryPromise(() => navigator.clipboard.writeText(text)).pipe(
		Effect.match({ onFailure: () => Message.Copied({ how: "refused" }), onSuccess: () => Message.Copied({ how: "copied" }) }),
	),
);
const Rest = Command.make("Chat.copyRests", {}, () => Effect.delay(Effect.succeed(Message.Rested()), "1500 millis"));
const SAYS = { copied: "Copied", refused: "Could not copy" };

// Copies what a program said, such as an error. It belongs into kit once a second package needs it.
export const CopyButton = Html.component({
	message: Message,
	model: Schema.Struct({ now: Schema.NullOr(Schema.Literals(["copied", "refused"])) }),
	name: "CopyButton",
	props: Schema.Struct({ text: Schema.String, words: Schema.String }),
}).make({
	init: () => ({ now: null }),
	update: {
		Copied: ($, { how }) => $.set({ now: how }).run(Rest.make()),
		Pressed: ($) => $.run(Copy.make({ text: $.props.text })),
		Rested: ($) => $.set({ now: null }),
	},
	view: (h, { now }) =>
		Button(h, now === null ? h.props.words : SAYS[now], { icon: now === "copied" ? CheckIcon : CopyIcon, size: "sm", variant: "ghost" })
			.key("copy")
			.on("click", Message.Pressed()),
});

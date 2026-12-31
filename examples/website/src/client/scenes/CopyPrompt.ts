import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { copyText } from "@shivaedev/client/adapters/copyText.ts";
import { Button } from "@shivaedev/kit/Button.ts";

const How = Schema.Literals(["copied", "refused"]);
const Message = UiSchema.TaggedEnum({ Answered: { how: How }, Pressed: {}, Rested: {} });

const Copy = Command.make("CopyPrompt.copy", { args: { text: Schema.String } }, ({ text }) =>
	copyText(text).pipe(Effect.match({ onFailure: () => Message.Answered({ how: "refused" }), onSuccess: () => Message.Answered({ how: "copied" }) })),
);
const Rest = Command.make("CopyPrompt.rest", {}, () => Effect.delay(Effect.succeed(Message.Rested()), "3500 millis"));
const SAYS = { copied: "Copied. Now paste it.", refused: "Your browser refused" };

export const CopyPrompt = Html.component({
	message: Message,
	model: Schema.Struct({ now: Schema.NullOr(How) }),
	name: "CopyPrompt",
	props: Schema.Struct({ text: Schema.String, words: Schema.String }),
}).make({
	init: () => ({ now: null }),
	update: {
		Answered: ($, { how }) => $.set({ now: how }).run(Rest.make()),
		Pressed: ($) => $.run(Copy.make({ text: $.props.text })),
		Rested: ($) => $.set({ now: null }),
	},
	view: (h, { now }) => Button(h, now === null ? h.props.words : SAYS[now]).on("click", Message.Pressed()),
});

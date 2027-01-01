import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { copyText } from "@shivaedev/client/adapters/copyText.ts";
import { Button } from "@shivaedev/kit/Button.ts";

const CopyResult = Schema.Literals(["copied", "refused"]);
const RESULT_LABELS = { copied: "Copied. Now paste it.", refused: "Your browser refused" };
const TIME_RESULT_IS_SHOWN = "3500 millis";

const Message = UiSchema.TaggedEnum({ CopyEnded: { result: CopyResult }, PressedCopy: {}, ResultExpired: {} });

const Copy = Command.make("CopyPrompt.copy", { args: { text: Schema.String } }, ({ text }) =>
	copyText(text).pipe(
		Effect.match({ onFailure: () => Message.CopyEnded({ result: "refused" }), onSuccess: () => Message.CopyEnded({ result: "copied" }) }),
	),
);
const ExpireResult = Command.make("CopyPrompt.expireResult", {}, () => Effect.delay(Effect.succeed(Message.ResultExpired()), TIME_RESULT_IS_SHOWN));

// The button that copies the visitor's prompt to the clipboard. For a few seconds after a press its label says how that went, then it shows `words`
// again.
export const CopyPrompt = Html.component({
	message: Message,
	model: Schema.Struct({ shownResult: Schema.NullOr(CopyResult) }),
	name: "CopyPrompt",
	props: Schema.Struct({ text: Schema.String, words: Schema.String }),
}).make({
	init: () => ({ shownResult: null }),
	update: {
		CopyEnded: ($, { result }) => $.set({ shownResult: result }).run(ExpireResult.make()),
		PressedCopy: ($) => $.run(Copy.make({ text: $.props.text })),
		ResultExpired: ($) => $.set({ shownResult: null }),
	},
	view: (h, { shownResult }) => Button(h, shownResult === null ? h.props.words : RESULT_LABELS[shownResult]).on("click", Message.PressedCopy()),
});

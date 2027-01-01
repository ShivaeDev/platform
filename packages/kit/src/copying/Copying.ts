import { Effect, Fiber, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { copyText } from "#adapters/copyText.ts";

// A text, or what makes it on the press.
export type Copied = string | Effect.Effect<string, { readonly message: string }>;
const Text = Schema.declare((value): value is Copied => typeof value === "string" || Effect.isEffect(value));

const AT_REST = { byHand: null, failed: null, isCopied: false };
const Message = UiSchema.TaggedEnum({ Copied: {}, Failed: { why: Schema.String }, Pressed: {}, Refused: { text: Schema.String }, Rested: {} });

const Copy = Command.make("kit/Copy", { args: { text: Text } }, ({ text }) =>
	Effect.gen(function* () {
		const making = yield* Effect.forkChild(typeof text === "string" ? Effect.succeed(text) : text, { startImmediately: true });
		const isCopied = yield* copyText(making);
		return yield* Effect.match(Fiber.join(making), {
			onFailure: ({ message }) => Message.Failed({ why: message }),
			onSuccess: (made) => (isCopied ? Message.Copied() : Message.Refused({ text: made })),
		});
	}),
);
const Rest = Command.make("kit/WaitBeforeRest", {}, () => Effect.delay(Effect.succeed(Message.Rested()), "1500 millis"));

export const Copying = Html.component({
	message: Message,
	model: Schema.Struct({ byHand: Schema.NullOr(Schema.String), failed: Schema.NullOr(Schema.String), isCopied: Schema.Boolean }),
	name: "Copying",
	props: Schema.Struct({ text: Text }),
	restore: false,
}).make({
	init: () => AT_REST,
	parts: (p, { byHand, ...model }) => ({
		...model,
		button: p.part("button", (button) => button.on("click", Message.Pressed())),
		// A text that the page has changed since then is not there to be copied any more.
		byHand: typeof p.props.text === "string" && p.props.text !== byHand ? null : byHand,
	}),
	update: {
		Copied: ($) => $.set({ ...AT_REST, isCopied: true }).run(Rest.make()),
		Failed: (_, { why }) => ({ ...AT_REST, failed: why }),
		Pressed: ($) => $.run(Copy.make({ text: $.props.text })),
		Refused: (_, { text }) => ({ ...AT_REST, byHand: text }),
		Rested: ($) => $.evolve({ isCopied: false }),
	},
});

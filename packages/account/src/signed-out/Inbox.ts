import { Effect, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { actions } from "#account.ts";

const Event = UiSchema.TaggedEnum({ Left: {} });
const Message = UiSchema.TaggedEnum({ Left: {}, Sent: {} });

const again = {
	name: "Account.sendConfirmation",
	run: ({ email, wanted }: { readonly email: string; readonly wanted: string }) =>
		Effect.flatMap(actions, ({ sendConfirmation }) => sendConfirmation.run({ "callbackURL": wanted, email })),
};

// Below the words that a link waits in somebody's inbox: send it again, or go back because the address was wrong.
export const Inbox = Html.component({
	events: Event,
	message: Message,
	model: Schema.Struct({ sent: Schema.Boolean }),
	name: "Inbox",
	props: Schema.Struct({ email: Schema.String, wanted: Schema.String }),
}).make({
	init: () => ({ sent: false }),
	update: { Left: ($) => $.emit(Event.Left()), Sent: () => ({ sent: true }) },
	view: (h, { sent }) =>
		// The server sends one of a kind a minute, so a second press may bring no second mail.
		Stack(h).children(
			sent && h.p.attr("role", "status").class("kit-hint").children("The link is on its way. It can take a minute. Look in your spam folder too."),
			Button(h, "Send another link", { onDone: Message.Sent(), runs: send(again, h.props), variant: "outline" }),
			Button(h, "Use another email", { variant: "ghost" }).on("click", Message.Left()),
		),
});

import { Effect, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { sends } from "@shivaedev/client/ui/sends.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { actions } from "#account.ts";

const Event = UiSchema.TaggedEnum({ Left: {} });
const Message = UiSchema.TaggedEnum({ Failed: {}, Left: {}, Pressed: {}, Sent: {} });

const again = sends(
	{
		name: "Account.sendConfirmation",
		run: ({ email, wanted }: { readonly email: string; readonly wanted: string }) =>
			Effect.flatMap(actions, ({ sendConfirmation }) => sendConfirmation.run({ "callbackURL": wanted, email })),
	},
	{ onFailure: () => Message.Failed(), onSuccess: () => Message.Sent() },
);

// Below the words that a link waits in somebody's inbox: send it again, or go back because the address was wrong.
export const Inbox = Html.component({
	events: Event,
	message: Message,
	model: Schema.Struct({ link: Schema.Literals(["asked", "none", "sent"]) }),
	name: "Inbox",
	props: Schema.Struct({ email: Schema.String, wanted: Schema.String }),
}).make({
	init: () => ({ link: "none" }),
	update: {
		Failed: ($) => $.set({ link: "none" }),
		Left: ($) => $.emit(Event.Left()),
		Pressed: ($) => ($.model.link === "asked" ? $.model : $.set({ link: "asked" }).run(again($.props))),
		Sent: ($) => $.set({ link: "sent" }),
	},
	view: (h, { link }) =>
		// The server sends one of a kind a minute, so a second press may bring no second mail.
		Stack(h).children(
			link === "sent"
				&& h.p.attr("role", "status").class("kit-hint").children("The link is on its way. It can take a minute. Look in your spam folder too."),
			Button(h, { variant: "outline" })
				.attr("aria-disabled", link === "asked" ? "true" : undefined)
				.on("click", Message.Pressed())
				.children(link === "asked" ? "Sending…" : "Send another link"),
			Button(h, { variant: "link" }).on("click", Message.Left()).children("Use another email"),
		),
});

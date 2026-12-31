import { Effect, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { sends } from "@shivaedev/client/ui/sends.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Row } from "@shivaedev/kit/Row.ts";
import { SettingsNote } from "@shivaedev/kit/SettingsNote.ts";
import type { AccountAuth } from "#AccountAuth.ts";
import { pagePath } from "#pageAddress.ts";

const Message = UiSchema.TaggedEnum({ Failed: {}, Pressed: {}, Sent: {} });

export function unconfirmedNote({ actions: { sendConfirmation } }: AccountAuth) {
	if (sendConfirmation === undefined) {
		return;
	}
	const confirms = sends(
		{
			name: sendConfirmation.name,
			run: ({ email, next }: { readonly email: string; readonly next?: string | undefined }) =>
				Effect.flatMap(pagePath, (path) => sendConfirmation.run({ "callbackURL": next ?? path, email })),
		},
		{ onFailure: () => Message.Failed(), onSuccess: () => Message.Sent() },
	);
	return Html.component({
		message: Message,
		model: Schema.Struct({ link: Schema.Literals(["asked", "none", "sent"]) }),
		name: "UnconfirmedNote",
		props: Schema.Struct({ email: Schema.String, next: Schema.optional(Schema.String) }),
	}).make({
		init: () => ({ link: "none" }),
		update: {
			Failed: ($) => $.set({ link: "none" }),
			Pressed: ($) => ($.model.link === "asked" ? $.model : $.set({ link: "asked" }).run(confirms($.props))),
			Sent: ($) => $.set({ link: "sent" }),
		},
		view: (h, { link }) => {
			if (link === "sent") {
				return SettingsNote(h).children(h.p.attr("role", "status").children(`We sent a confirmation link to ${h.props.email}.`));
			}
			const asks = Button(h, { variant: "outline" })
				.attr("aria-disabled", link === "asked" ? "true" : undefined)
				.on("click", Message.Pressed());
			return SettingsNote(h).children(
				Row(h).children(
					h.p.children("Your email isn't confirmed yet. Confirm it so you can reset your password if you forget it."),
					asks.children("Send confirmation link"),
				),
			);
		},
	});
}

import { Effect, Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { UiAtom, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { sends } from "@shivaedev/client/ui/sends.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Row } from "@shivaedev/kit/Row.ts";
import { SettingsNote } from "@shivaedev/kit/SettingsNote.ts";
import { actions } from "#account.ts";
import { pagePath } from "#pageAddress.ts";

// How often a link went to an address since the page was loaded, so another page that asks says that there is one.
const sent = Atom.family((_email: string) => Atom.keepAlive(Atom.make(0)));
const Sent = UiAtom.family(sent, { name: "ConfirmationsSent" });

const Message = UiSchema.TaggedEnum({ Failed: {}, Pressed: {}, Sent: {} });

interface Asked {
	readonly email: string;
	readonly next?: string | undefined;
}

const confirms = sends(
	{
		name: "Account.sendConfirmation",
		run: Effect.fnUntraced(function* ({ email, next }: Asked) {
			yield* (yield* actions).sendConfirmation.run({ "callbackURL": next ?? (yield* pagePath), email });
			(yield* AtomRegistry).update(sent(email), (times) => times + 1);
		}),
	},
	{ onFailure: () => Message.Failed(), onSuccess: () => Message.Sent() },
);

export const ConfirmationNote = Html.component({
	message: Message,
	model: Schema.Struct({ link: Schema.Literals(["asked", "none", "sent"]) }),
	name: "ConfirmationNote",
	props: Schema.Struct({ adds: Schema.optional(Schema.Boolean), email: Schema.String, next: Schema.optional(Schema.String) }),
	reads: { times: { provider: Sent, select: (_: unknown, { email }: { readonly email: string }) => email } },
}).make({
	init: () => ({ link: "none" }),
	update: {
		Failed: ($) => $.set({ link: "none" }),
		Pressed: ($) => ($.model.link === "asked" ? $.model : $.set({ link: "asked" }).run(confirms($.props))),
		Sent: ($) => $.set({ link: "sent" }),
	},
	view: (h, { link }) => {
		const { adds = false, email } = h.props;
		const { times } = h.reads;
		const gains = adds ? "reset your password and add other ways to sign in" : "reset your password";
		return SettingsNote(h).children(
			Row(h).children(
				// Two notes can stand on one page, and only the one that was pressed speaks. The key makes it say the same words again.
				h.div
					.attr("role", link === "none" ? undefined : "status")
					.children(h.p.key(`${times}`).children(times === 0 ? `Confirm ${email} so you can ${gains}.` : `A link is on its way to ${email}.`)),
				Button(h, { variant: "outline" })
					.attr("aria-disabled", link === "asked" ? "true" : undefined)
					.on("click", Message.Pressed())
					.children(times === 0 ? "Send confirmation link" : "Send another link"),
			),
		);
	},
});

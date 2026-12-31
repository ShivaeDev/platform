import { Effect, Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { UiAtom } from "effect/ui";
import { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Card } from "@shivaedev/kit/Card.ts";
import { Row } from "@shivaedev/kit/Row.ts";
import { actions } from "#account.ts";
import { pagePath } from "#pageAddress.ts";

// How often a link went to an address since the page was loaded, so another page that asks says that there is one.
const sent = Atom.family((_email: string) => Atom.keepAlive(Atom.make(0)));
const Sent = UiAtom.family(sent, { name: "ConfirmationsSent" });

interface Asked {
	readonly email: string;
	readonly next?: string | undefined;
}

const confirms = {
	name: "Account.sendConfirmation",
	run: Effect.fnUntraced(function* ({ email, next }: Asked) {
		yield* (yield* actions).sendConfirmation.run({ "callbackURL": next ?? (yield* pagePath), email });
		(yield* AtomRegistry).update(sent(email), (times) => times + 1);
	}),
};

export const ConfirmationNote = Html.component({
	message: Schema.Never,
	model: Schema.Null,
	name: "ConfirmationNote",
	props: Schema.Struct({ adds: Schema.optional(Schema.Boolean), email: Schema.String, next: Schema.optional(Schema.String) }),
	reads: { times: { provider: Sent, select: (_: unknown, { email }: { readonly email: string }) => email } },
}).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => {
		const { adds = false, email } = h.props;
		const { times } = h.reads;
		const gains = adds ? "reset your password and add other ways to sign in" : "reset your password";
		return Card(h).children(
			Row(h).children(
				// The key makes a screen reader say the same words again.
				h.div
					.attr("role", "status")
					.children(h.p.key(`${times}`).children(times === 0 ? `Confirm ${email} so you can ${gains}.` : `A link is on its way to ${email}.`)),
				Button(h, times === 0 ? "Send confirmation link" : "Send another link", { runs: send(confirms, h.props), variant: "outline" }),
			),
		);
	},
});

import { Schema, Stream } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { Subscription, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import type { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import { contents } from "@shivaedev/kit/contents.ts";
import type { Kind } from "@shivaedev/push/Kind.ts";
import { askPerson } from "#client/ui/commands.ts";
import { type NeedsPhone, offeredKind, type PhoneNews, phoneNews } from "#client/ui/phoneNews.ts";

const Message = UiSchema.TaggedEnum({ PhoneMayAsk: {} });

const ask = sends(askPerson, { failures: { NativeFailed: "silent" } });

// Only what the phone itself asks, and only for a kind that is on already: one that starts off waits until the person turns it on, and their
// answer to the phone is no choice about it.
function isAskable(phone: PhoneNews | undefined, kind: string) {
	return phone?.status === "off" && offeredKind(phone, kind)?.wanted === true;
}

const Ask = Html.component({ message: Message, model: Schema.Null, name: "AskForNotifications", props: Schema.Struct({ kind: Schema.String }) }).make(
	{
		init: () => null,
		subscriptions: ({ props }) => [
			Subscription.make("ask", props.kind, (kind) =>
				Atom.toStream(phoneNews).pipe(
					Stream.filter((phone) => isAskable(phone, kind)),
					Stream.map(() => Message.PhoneMayAsk()),
					Stream.take(1),
				),
			),
		],
		update: ($) => $.run(ask(undefined)),
		view: contents,
	},
);

// Lets the phone ask once this is on the page, where the page itself says why: a conversation wants to tell of an answer. It draws nothing.
export function AskForNotifications<M>(h: Html.H<M>, { kind }: { readonly kind: Kind }): View.Content<M, NeedsPhone | SendCommand> {
	return Ask(h, { key: kind, props: { kind } });
}

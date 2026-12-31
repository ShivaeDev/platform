import { Schema } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import type { Kind } from "@shivaedev/push/Kind.ts";
import { askPerson } from "#client/ui/commands.ts";
import { type NeedsPhone, offeredKind, type PhoneNews, phoneNews } from "#client/ui/phoneNews.ts";

// Only what the phone itself asks, and only for a kind that is on already: one that starts off waits until the person turns it on, and their
// answer to the phone is no choice about it.
function isAskable(phone: PhoneNews | undefined, kind: string) {
	return phone?.status === "off" && offeredKind(phone, kind)?.wanted === true;
}

const Ask = part("AskForNotifications", {
	props: { kind: Schema.String },
	queries: () => ({ phone: phoneNews }),
	starts: ({ asked, kind, phone, set }) => !asked && isAskable(phone, kind) && [set({ asked: true }), send(askPerson, {}, { silent: true })],
	state: { asked: false },
	view: () => false,
});

// Lets the phone ask once this is on the page, where the page itself says why: a conversation wants to tell of an answer. It draws nothing.
export function AskForNotifications<M>(
	h: Html.H<M>,
	{ kind }: { readonly kind: Kind },
): View.Content<M, NeedsPhone | View.Requirements<ReturnType<typeof Ask>>> {
	return Ask(h, { key: kind, kind });
}

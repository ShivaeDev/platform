import { Schema } from "effect";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import type { Component, View } from "effect/ui";
import { Html } from "effect/ui/html";
import type { ForSignedIn, NeedsAuth, PageAt } from "@shivaedev/client/ui/needs.ts";
import type { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import { Session } from "@shivaedev/client/ui/Session.ts";
import { receivesNoMail } from "@shivaedev/identity/receivesNoMail.ts";
import { ConfirmationNote } from "#settings/ConfirmationNote.ts";
import { OffersMeanwhile } from "#ways/offers.ts";

type Needed = AtomRegistry | Component.Shared<"Session"> | ForSignedIn | NeedsAuth | PageAt<"/confirm-email"> | SendCommand;

const Note = Html.component({
	message: Schema.Never,
	model: Schema.Null,
	name: "UnconfirmedNote",
	reads: { offers: OffersMeanwhile, session: Session },
}).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => {
		const { email, emailVerified } = h.reads.session.user;
		return emailVerified || receivesNoMail(email) || h.reads.offers?.resetsPassword !== true
			? h.div.attr("hidden", "")
			: ConfirmationNote(h, { props: { email } });
	},
});

// Asks somebody to confirm their address, on any page of theirs. It shows nothing once they have, to a guest, who has none, or where the server sends no mail.
export const UnconfirmedNote: <M>(h: Html.H<M>, placed?: { readonly key?: string }) => View.Content<M, Needed> = (h, placed = {}) => Note(h, placed);

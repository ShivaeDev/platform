import { Schema } from "effect";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";
import type { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Card } from "@shivaedev/kit/Card.ts";
import { keepsPlace } from "@shivaedev/kit/keepsPlace.ts";
import { Row } from "@shivaedev/kit/Row.ts";
import type { Kind } from "@shivaedev/push/Kind.ts";
import { decline, phoneFails, turnOn } from "#client/ui/commands.ts";
import { type NeedsPhone, offeredKind, PhoneNewsNow } from "#client/ui/phoneNews.ts";

export interface NotificationOfferOptions {
	readonly description?: string;
	readonly kind: Kind;
	readonly yes?: string;
}

// Neither answer stands out, because the app takes both.
const Offer = Html.component({
	message: Schema.Never,
	model: Schema.Null,
	name: "NotificationOffer",
	props: Schema.Struct({ description: Schema.optional(Schema.String), kind: Schema.String, words: Schema.String, yes: Schema.String }),
	reads: { phone: PhoneNewsNow },
}).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => {
		const { phone } = h.reads;
		const { description, kind, words, yes } = h.props;
		const news = phone && offeredKind(phone, kind);
		return keepsPlace(h).children(
			news !== undefined
				&& Card(h, words, { description }).children(
					Row(h).children(
						Button(h, yes, { runs: send(turnOn, { kind, wanted: news.wanted }, phoneFails), variant: "outline" }),
						Button(h, "No thanks", { runs: send(decline, { kind }), variant: "outline" }),
					),
				),
		);
	},
});

// Asks beside the thing itself whether the person wants this kind of news on this phone. It is gone once they answered.
export function NotificationOffer<M>(
	h: Html.H<M>,
	words: string,
	{ description, kind, yes = "Yes" }: NotificationOfferOptions,
): View.Content<M, NeedsPhone | SendCommand> {
	return Offer(h, { key: kind, props: { description, kind, words, yes } });
}

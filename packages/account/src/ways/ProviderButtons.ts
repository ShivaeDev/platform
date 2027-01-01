import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { lastSignIn } from "@shivaedev/client/ways/lastSignIn.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { OffersMeanwhile } from "#ways/offers.ts";
import { ProviderButton } from "#ways/ProviderButton.ts";

export const ProviderButtons = Html.component({
	message: Schema.Never,
	model: Schema.Null,
	name: "ProviderButtons",
	reads: { offers: OffersMeanwhile },
}).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => {
		const { password = false, providers = [] } = h.reads.offers ?? {};
		const last = providers.length === 0 ? undefined : lastSignIn();
		return Stack(h)
			.attr("hidden", providers.length === 0 ? "" : undefined)
			.children(
				last === "email" && password && h.p.class("kit-hint").children("Last time you signed in with your password."),
				providers.map(({ id, name }) =>
					ProviderButton(h, { key: id, label: `Continue with ${name}`, note: last === id ? "Last used" : undefined, provider: id }),
				),
			);
	},
});

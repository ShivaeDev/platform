import { Effect, Schema } from "effect";
import { Component, UiSchema } from "effect/ui";
import { Html, HtmlSubscription } from "effect/ui/html";
import { installedPage } from "@shivaedev/client/hostOrigin.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import { pageForRefusal } from "@shivaedev/client/ways/pageForRefusal.ts";
import { Badge } from "@shivaedev/kit/Badge.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { actions } from "#account.ts";
import { askedPage, pageAddress } from "#pageAddress.ts";
import { providerMark } from "#ways/providerMark.ts";

const Message = UiSchema.TaggedEnum({ Pressed: {}, Stayed: {} });

interface Pages {
	readonly provider: string;
	readonly returnTo: string | undefined;
}

const leaves = sends(
	{
		name: "Account.signInWith",
		run: ({ provider, returnTo }: Pages) =>
			Effect.flatMap(actions, ({ signInWith }) =>
				signInWith.run({ "callbackURL": returnTo ?? askedPage(), "errorCallbackURL": pageForRefusal(pageAddress().href), provider }),
			),
	},
	{ onFailure: () => Message.Stayed(), onSuccess: () => (installedPage() ? Message.Stayed() : Component.noop) },
);

// Leads to a provider's own page and brings the person back to `returnTo`. It stays busy meanwhile, because this page is about to go. In an
// installed app the provider's page opens over this one, which the person may close.
export const ProviderButton = Html.component({
	message: Message,
	model: Schema.Struct({ leaving: Schema.Boolean }),
	name: "ProviderButton",
	props: Schema.Struct({
		label: Schema.String,
		note: Schema.optional(Schema.String),
		provider: Schema.String,
		returnTo: Schema.optional(Schema.String),
	}),
}).make({
	init: () => ({ leaving: false }),
	// The browser's back button brings this page as it was left, busy.
	subscriptions: ({ model }) => [model.leaving && HtmlSubscription.onVisibility((visible) => (visible ? Message.Stayed() : undefined))],
	update: {
		Pressed: ($) => ($.model.leaving ? $.model : $.set({ leaving: true }).run(leaves({ provider: $.props.provider, returnTo: $.props.returnTo }))),
		Stayed: ($) => $.set({ leaving: false }),
	},
	view: (h, { leaving }) =>
		Button(h, h.props.label, { disabled: leaving, icon: providerMark(h.props.provider), variant: "outline" })
			.on("click", Message.Pressed())
			.children(h.props.note !== undefined && Badge(h, h.props.note)),
});

import { Effect, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html, HtmlSubscription } from "effect/ui/html";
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
	{ onFailure: () => Message.Stayed() },
);

// Leads to a provider's own page and brings the person back to `returnTo`. It stays busy meanwhile, because this page is about to go.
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
		Button(h, { variant: "outline" })
			.attr("aria-disabled", leaving ? "true" : undefined)
			.on("click", Message.Pressed())
			.children(providerMark(h, h.props.provider), h.props.label, h.props.note !== undefined && Badge(h).children(h.props.note)),
});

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

const Message = UiSchema.TaggedEnum({ Pressed: {}, Stayed: {}, Turned: { visible: Schema.Boolean } });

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
	model: Schema.Struct({ person: Schema.Literals(["here", "leaving", "away"]) }),
	name: "ProviderButton",
	props: Schema.Struct({
		label: Schema.String,
		note: Schema.optional(Schema.String),
		provider: Schema.String,
		returnTo: Schema.optional(Schema.String),
	}),
}).make({
	init: () => ({ person: "here" }),
	// The browser's back button brings this page as it was left, busy. Right after the press the page is still visible.
	subscriptions: ({ model }) => [model.person !== "here" && HtmlSubscription.onVisibility((visible) => Message.Turned({ visible }))],
	update: {
		Pressed: ($) =>
			$.model.person === "here" ? $.set({ person: "leaving" }).run(leaves({ provider: $.props.provider, returnTo: $.props.returnTo })) : $.model,
		Stayed: ($) => $.set({ person: "here" }),
		Turned: ($, { visible }) => (visible ? $.set({ person: $.model.person === "away" ? "here" : $.model.person }) : $.set({ person: "away" })),
	},
	view: (h, { person }) =>
		Button(h, h.props.label, { disabled: person !== "here", icon: providerMark(h.props.provider), variant: "outline" })
			.on("click", Message.Pressed())
			.children(h.props.note !== undefined && Badge(h, h.props.note)),
});

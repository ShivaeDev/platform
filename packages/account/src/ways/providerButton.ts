import { Effect, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { sends } from "@shivaedev/client/ui/sends.ts";
import { pageForRefusal } from "@shivaedev/client/ways/pageForRefusal.ts";
import { Badge } from "@shivaedev/kit/Badge.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import type { AccountAuth } from "#AccountAuth.ts";
import { pageAddress } from "#adapters/pageAddress.ts";
import { providerMark } from "#ways/providerMark.ts";

const Message = UiSchema.TaggedEnum({ Pressed: {}, Stayed: {} });

type SignInWith = NonNullable<AccountAuth["actions"]["signInWith"]>;

interface Pages {
	readonly provider: string;
	readonly returnTo: string;
}

// Leads to a provider's own page and brings the person back to `returnTo`. It stays busy meanwhile, because this page is about to go.
export function providerButton({ name, run }: SignInWith) {
	const leaves = sends(
		{
			name,
			run: ({ provider, returnTo }: Pages) =>
				Effect.suspend(() => run({ "callbackURL": returnTo, "errorCallbackURL": pageForRefusal(pageAddress().href), provider })),
		},
		{ onFailure: () => Message.Stayed() },
	);
	return Html.component({
		message: Message,
		model: Schema.Struct({ leaving: Schema.Boolean }),
		name: "ProviderButton",
		props: Schema.Struct({
			label: Schema.String,
			note: Schema.optional(Schema.String),
			provider: Schema.String,
			returnTo: Schema.String,
		}),
	}).make({
		init: () => ({ leaving: false }),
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
}

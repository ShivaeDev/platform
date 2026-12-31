import { Effect, Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { installedPage } from "@shivaedev/client/hostOrigin.ts";
import { pageHidden } from "@shivaedev/client/pageHidden.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { pageForRefusal } from "@shivaedev/client/ways/pageForRefusal.ts";
import { Badge } from "@shivaedev/kit/Badge.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { actions } from "#account.ts";
import { askedPage, pageAddress } from "#pageAddress.ts";
import { providerMark } from "#ways/providerMark.ts";

interface Pages {
	readonly provider: string;
	readonly returnTo: string | undefined;
}

function signInWith({ provider, returnTo }: Pages) {
	return Effect.flatMap(actions, (own) =>
		own.signInWith.run({ "callbackURL": returnTo ?? askedPage(), "errorCallbackURL": pageForRefusal(pageAddress().href), provider }),
	);
}

// How often the person came back to this page. A page that the browser had frozen hears that it was hidden and is shown again at once.
const returns = Atom.make((get) => {
	let times = 0;
	get.subscribe(pageHidden, (hidden) => {
		times += hidden ? 0 : 1;
		get.setSelf(times);
	});
	return times;
});

// Leads to a provider's own page and brings the person back to `returnTo`. It stays off meanwhile, because this page is about to go. In an
// installed app the provider's page opens over this one, which the person may close. The browser's back button brings this page as it was left.
export const ProviderButton = part("ProviderButton", {
	props: {
		label: Schema.String,
		note: Schema.optional(Schema.String),
		provider: Schema.String,
		returnTo: Schema.optional(Schema.String),
	},
	queries: () => ({ returned: returns }),
	starts: ({ returned, set }, before) => before !== undefined && returned > before.returned && set({ leaving: false }),
	state: { leaving: false },
	view: (h, { label, leaving, note, provider, returnTo, set }) =>
		Button(h, label, {
			disabled: leaving,
			icon: providerMark(provider),
			onDone: set({ leaving: !installedPage() }),
			runs: send(signInWith, { provider, returnTo }),
			variant: "outline",
		}).children(note !== undefined && Badge(h, note)),
});

import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";
import type { Auth } from "@shivaedev/client/Auth.ts";
import { installedPage } from "@shivaedev/client/hostOrigin.ts";
import { runningApp } from "@shivaedev/client/ui/runningApp.ts";
import type { SignInOffers } from "@shivaedev/identity/signInOffers.ts";

const NOTHING: SignInOffers = { changesEmail: false, password: false, providers: [], resetsPassword: false };

// An installed app opens a provider's page in a browser that cannot hand the session back, so it does not offer one.
function offeredHere(offers: SignInOffers): SignInOffers {
	return installedPage() ? { ...offers, providers: [] } : offers;
}

export const offersOf = Atom.family(({ actions: { signInOffers } }: Auth) =>
	Atom.make((get): AsyncResult.AsyncResult<SignInOffers> => {
		const answer = get(signInOffers);
		return AsyncResult.isInitial(answer) ? AsyncResult.initial(true) : AsyncResult.success(offeredHere(AsyncResult.getOrElse(answer, () => NOTHING)));
	}),
);

// `undefined` while the server has not said it. A signed-out page does not wait: it shows its form until it hears that nobody has a password.
export const OffersMeanwhile = UiAtom.share(
	Atom.make((get): SignInOffers | undefined => {
		const app = get(runningApp);
		const answer = app === undefined ? AsyncResult.initial(true) : get(app.auth.actions.signInOffers);
		return AsyncResult.isSuccess(answer) ? offeredHere(answer.value) : undefined;
	}),
	{ name: "SignInOffers" },
);

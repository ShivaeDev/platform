import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { installedPage } from "@shivaedev/client/hostOrigin.ts";
import type { SignInOffers } from "@shivaedev/identity/signInOffers.ts";
import type { AccountAuth } from "#AccountAuth.ts";

const NOTHING: SignInOffers = { password: false, providers: [] };

// The page is whole without them, so an answer that failed offers nothing. An installed app opens a provider's page in a browser that cannot
// hand the session back, so it does not offer one.
export function offersOf({ actions: { signInOffers } }: AccountAuth): Atom.Atom<AsyncResult.AsyncResult<SignInOffers>> {
	return Atom.make((get) => {
		const answer = signInOffers === undefined ? AsyncResult.success(NOTHING) : get(signInOffers);
		if (AsyncResult.isInitial(answer)) {
			return AsyncResult.initial(true);
		}
		const offered = AsyncResult.getOrElse(answer, () => NOTHING);
		return AsyncResult.success(installedPage() ? { ...offered, providers: [] } : offered);
	});
}

import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { Route } from "effect/ui";
import { type AuthOptions, makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { anybody, signedIn, signedOut } from "@shivaedev/client/ui/pages.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import type { ClientOptions } from "@shivaedev/contract/ClientOptions.ts";
import { Account } from "@shivaedev/identity/generated/Account.ts";
import { accountSections } from "#accountSections.ts";
import { confirmEmail } from "#confirmEmail.ts";
import { signInWays } from "#signInWays.ts";

const SiteRoute = Route.union({
	Account: Route.make("/account"),
	ConfirmEmail: Route.make("/confirm-email"),
	Home: Route.make("/"),
	Missing: Route.make("/*"),
	SignIn: Route.make("/sign-in"),
});

// An app with nothing but the pages of an account.
export function site(
	options: ClientOptions,
	{ fetch }: Pick<AuthOptions, "fetch"> = {},
	onConnect: (registry: AtomRegistry) => void = () => undefined,
) {
	const auth = makeAuth({ fetch });
	const { api, client } = connect({ account: Account }, options);
	const { AccountSection, DataSection } = accountSections({ account: api.account, auth, goes: "Your notes go with it. This cannot be undone." });
	const ConfirmEmail = confirmEmail(auth);
	const SignInWays = signInWays(auth);
	const app = sessionApp(SiteRoute, {
		auth,
		client,
		onConnect,
		pages: {
			Account: signedIn((h) => h.main(h.h1("Your account"), AccountSection(h, {}), DataSection(h, {}))),
			ConfirmEmail: anybody((h) => h.main(ConfirmEmail(h, {}))),
			Home: anybody((h) => h.h1("Home")),
			Missing: anybody((h) => h.h1("Page not found")),
			SignIn: signedOut((h) => h.main(h.h1("Sign in"), SignInWays(h, {}))),
		},
	});
	return { app, client };
}

import { Route } from "effect/ui";
import type { Html } from "effect/ui/html";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { Account as AccountContract } from "@shivaedev/identity/generated/Account.ts";
import { AccountSection } from "#AccountSection.ts";
import { accountPages } from "#accountPages.ts";
import { accountRoutes } from "#accountRoutes.ts";
import { DataSection } from "#DataSection.ts";
import { ProviderButton } from "#ways/ProviderButton.ts";

const auth = makeAuth();
const { client } = connect({ account: AccountContract });
const Missing = page("/*", { title: "Page not found", view: (h, { title }) => h.h1(title), who: "anybody" });
const Account = page("/account", { title: "Your account", view: (h) => AccountSection(h), who: "signedIn" });
export const ownSignIn = page("/sign-in", {
	title: "Sign in",
	view: (h) => h.main(ProviderButton(h, { label: "Sign in with GitHub", provider: "github" })),
	who: "signedOut",
});
const missing = Route.make("/*");
const account = Route.make("/account");
const AppRoute = Route.union({ ...accountRoutes, Account: account, Missing: missing });

export function parts<M>(h: Html.H<M>) {
	return h.main(
		// @ts-expect-error the words before a deletion are missing
		DataSection(h),
		// @ts-expect-error the words before a deletion have another name
		DataSection(h, { goes: "Gone." }),
	);
}

const NoMailed = Route.union({ Account: account, Missing: missing, SignIn: accountRoutes.SignIn });
export const noMailedPages = sessionApp(NoMailed, {
	auth,
	client,
	// @ts-expect-error the mails of the page lead to addresses without a page
	pages: {
		...accountPages(NoMailed),
		Account,
		Missing,
	},
});

export const noPages = sessionApp(AppRoute, {
	auth,
	client,
	// @ts-expect-error the app has the routes and forgot the pages
	pages: { Account, Missing },
});

export const visitors = sessionApp(AppRoute, {
	auth,
	client,
	pages: {
		...accountPages(AppRoute),
		// @ts-expect-error a visitor has no account to change
		Account: page("/account", { title: "Your account", view: (h) => AccountSection(h), who: "anybody" }),
		Missing,
	},
});

export const notConnected = sessionApp(AppRoute, {
	auth,
	// @ts-expect-error the app never connected with identity's contract
	client: connect({}).client,
	pages: {
		...accountPages(AppRoute),
		Account,
		Missing,
	},
});

const { ResetPassword, SignIn, SignUp } = accountRoutes;
const NoMailPage = Route.union({ Missing: missing, ResetPassword, SignIn, SignUp });
// @ts-expect-error a page to sign up without the page behind the mail that it sends
export const noWayOn = accountPages(NoMailPage);

// @ts-expect-error a mail leads to an address that the app has moved
export const moved = accountPages(Route.union({ Missing: missing, ResetPassword: Route.make("/new-password"), SignIn: accountRoutes.SignIn }));

export const otherAuth = sessionApp(AppRoute, {
	// @ts-expect-error the auth of a story or of the app's own has no action for an account
	auth: { actions: { signOut: auth.actions.signOut }, session: auth.session },
	client,
	pages: {
		...accountPages(AppRoute),
		Account,
		Missing,
	},
});

const Narrow = Route.union({ Missing: missing, ResetPassword: Route.make("/reset-password"), SignIn });
// @ts-expect-error a route without the search that the page reads would ask for another password after one was saved
export const narrow = accountPages(Narrow);

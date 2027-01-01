import { Route } from "effect/ui";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { Account } from "@shivaedev/identity/generated/Account.ts";
import { AccountPreferences } from "@shivaedev/identity/generated/AccountPreferences.ts";
import { AccountSection } from "#AccountSection.ts";
import { accountPages } from "#accountPages.ts";
import { accountRoutes } from "#accountRoutes.ts";
import { DataSection } from "#DataSection.ts";
import { TimeZoneNote } from "#TimeZoneNote.ts";
import { UnconfirmedNote } from "#UnconfirmedNote.ts";

const SiteRoute = Route.union({
	...accountRoutes,
	Account: Route.make("/account"),
	Home: Route.make("/"),
	Missing: Route.make("/*"),
	Notes: Route.make("/notes"),
	Settings: Route.make("/settings"),
});

const WARNING = "Your notes go with it. This cannot be undone.";

// An app with nothing but the pages of an account.
export function site() {
	const auth = makeAuth();
	const { client } = connect({ account: Account, preferences: AccountPreferences });
	return sessionApp(SiteRoute, {
		auth,
		client,
		pages: {
			...accountPages(SiteRoute),
			Account: page("/account", {
				title: "Your account",
				view: (h, { title }) => h.main(h.h1(title), AccountSection(h), DataSection(h, { warning: WARNING })),
				who: "signedIn",
			}),
			Home: page("/", { title: "Home", view: (h, { title }) => h.main(h.h1(title)), who: "anybody" }),
			Missing: page("/*", { title: "Page not found", view: (h, { title }) => h.main(h.h1(title)), who: "anybody" }),
			Notes: page("/notes", { title: "Your notes", view: (h, { title }) => h.main(h.h1(title), UnconfirmedNote(h)), who: "signedIn" }),
			Settings: page("/settings", { title: "Settings", view: (h, { title }) => h.main(h.h1(title), TimeZoneNote(h)), who: "signedIn" }),
		},
	});
}

import { Route } from "effect/ui";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { Account } from "@shivaedev/identity/generated/Account.ts";
import { AccountSection } from "#AccountSection.ts";
import { accountPages } from "#accountPages.ts";
import { accountRoutes } from "#accountRoutes.ts";
import { DataSection } from "#DataSection.ts";
import { UnconfirmedNote } from "#UnconfirmedNote.ts";

const SiteRoute = Route.union({
	...accountRoutes,
	Account: Route.make("/account"),
	Home: Route.make("/"),
	Missing: Route.make("/*"),
	Notes: Route.make("/notes"),
});

const WARNING = "Your notes go with it. This cannot be undone.";

// An app with nothing but the pages of an account.
export function site() {
	const auth = makeAuth();
	const { client } = connect({ account: Account });
	return sessionApp(SiteRoute, {
		auth,
		client,
		pages: {
			...accountPages(SiteRoute),
			Account: page("/account", {
				title: "Your account",
				view: (h, { title }) => h.main(h.h1(title), AccountSection(h, {}), DataSection(h, { props: { warning: WARNING } })),
				who: "signedIn",
			}),
			Home: page("/", { title: "Home", view: (h, { title }) => h.main(h.h1(title)), who: "anybody" }),
			Missing: page("/*", { title: "Page not found", view: (h, { title }) => h.main(h.h1(title)), who: "anybody" }),
			Notes: page("/notes", { title: "Your notes", view: (h, { title }) => h.main(h.h1(title), UnconfirmedNote(h, {})), who: "signedIn" }),
		},
	});
}

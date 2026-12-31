import { Route } from "effect/ui";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { accountPages } from "#accountPages.ts";
import { accountRoutes } from "#accountRoutes.ts";

const SiteRoute = Route.union({ Missing: Route.make("/*"), SignIn: accountRoutes.SignIn });

// An app like Tally, where people only sign in, and which draws that page itself.
export function fewPages() {
	return sessionApp(SiteRoute, {
		auth: makeAuth(),
		client: connect({}).client,
		pages: {
			...accountPages(SiteRoute, (h, { content, title, ...shown }) => h.main(h.h1(shown.page === "SignIn" ? "Coverage reports" : title), content)),
			Missing: page("/*", { title: "Home", view: (h, { title }) => h.main(h.h1(title)), who: "anybody" }),
		},
	});
}
